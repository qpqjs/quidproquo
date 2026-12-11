import { verifySecureUrlToken } from '@qpqjs/actionprocessor-node';
import { buildFileDownloadContentDisposition, FileActionType } from '@qpqjs/core';

import express, { Express, Request, Response } from 'express';
import * as fs from 'fs/promises';
import multer from 'multer';
import * as path from 'path';

import { closeHttpServerGracefully } from '../logic';
import { delayForAction } from '../logic/withProcessorDelay';
import { DevServerPluginStop } from '../plugins/types/DevServerPluginStop';
import { ResolvedDevServerConfig } from '../types';

const ensureParentDirectoryExists = async (filePath: string): Promise<void> => {
  const parentDir = path.dirname(filePath);
  await fs.mkdir(parentDir, { recursive: true });
};

// A token names an absolute path. Only paths under the storage root are served or written,
// whatever the token says: the signature proves who minted it, not that the path is sane.
const isInsideStoragePath = (storagePath: string, fullFilepath: string): boolean => {
  const relative = path.relative(path.resolve(storagePath), path.resolve(fullFilepath));
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
};

export const fileStorageImplementation = async (devServerConfig: ResolvedDevServerConfig): Promise<DevServerPluginStop> => {
  const app: Express = express();
  const upload = multer({ storage: multer.memoryStorage() });

  const port = devServerConfig.fileStorageConfig.secureUrlPort;

  console.log(`Starting QPQ File Storage Server on port ${port}`);

  // CORS headers for all endpoints
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Headers', '*');
    res.header('Access-Control-Allow-Methods', '*');
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Credentials', 'false');

    // Handle OPTIONS preflight requests
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }

    next();
  });

  // Health check endpoint
  app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'qpq-file-storage' });
  });

  // Secure download endpoint
  app.get('/secure-download', async (req: Request, res: Response): Promise<void> => {
    try {
      const token = req.query.token as string;

      if (!token) {
        res.status(400).json({ error: 'Missing token parameter' });
        return;
      }

      const tokenData = verifySecureUrlToken(token, devServerConfig.fileStorageConfig.secureUrlSecret);

      if (!tokenData) {
        res.status(401).json({ error: 'Invalid or expired token' });
        return;
      }

      if (tokenData.operation !== 'download') {
        res.status(403).json({ error: 'Invalid token operation' });
        return;
      }

      if (!isInsideStoragePath(devServerConfig.fileStorageConfig.storagePath, tokenData.fullFilepath)) {
        res.status(403).json({ error: 'Token path is outside the storage root' });
        return;
      }

      await delayForAction(devServerConfig.delay, FileActionType.GenerateTemporarySecureUrl);

      try {
        // Check if file exists
        await fs.access(tokenData.fullFilepath);

        // Mirror real S3: serve the object's stored mimetype + content-disposition (written as a
        // sidecar by the binary-write processor) so e.g. a PDF renders inline instead of force-
        // downloading. No sidecar → fall back to the generic attachment download.
        const filename = path.basename(tokenData.fullFilepath);
        let contentDisposition = `attachment; filename="${filename}"`;
        let contentType: string | undefined;
        try {
          const meta = JSON.parse(await fs.readFile(`${tokenData.fullFilepath}.qpqmeta.json`, 'utf8'));
          if (meta.mimetype) {
            contentType = meta.mimetype;
          }
          if (meta.contentDisposition === 'inline') {
            contentDisposition = 'inline';
          } else if (meta.contentDisposition) {
            contentDisposition = `${meta.contentDisposition}; filename="${filename}"`;
          }
        } catch {
          // No sidecar metadata → keep the default attachment behaviour.
        }

        // A link made to download under a name says so itself, as a presigned S3 link does.
        if (tokenData.downloadFilename) {
          contentDisposition = buildFileDownloadContentDisposition(tokenData.downloadFilename);
        }

        if (contentType) {
          res.setHeader('Content-Type', contentType);
        }
        res.setHeader('Content-Disposition', contentDisposition);
        // A link made with a Cache-Control answers with it, as a presigned S3 link does.
        if (tokenData.cacheControl) {
          res.setHeader('Cache-Control', tokenData.cacheControl);
        }

        // Stream the file
        const fileBuffer = await fs.readFile(tokenData.fullFilepath);
        res.send(fileBuffer);
      } catch (error: any) {
        if (error.code === 'ENOENT') {
          res.status(404).json({ error: 'File not found' });
          return;
        }
        throw error;
      }
    } catch (error) {
      console.error('Error in secure-download:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  const writeUploadFromToken = async (
    token: string | undefined,
    buffer: Buffer | undefined,
    res: Response,
    objectMetadata?: { mimetype?: string; contentDisposition?: string },
  ): Promise<void> => {
    if (!token) {
      console.log('Upload attempt with missing token');
      res.status(400).json({ error: 'Missing token parameter' });
      return;
    }

    const tokenData = verifySecureUrlToken(token, devServerConfig.fileStorageConfig.secureUrlSecret);

    if (!tokenData) {
      console.log('Upload attempt with invalid/expired token');
      res.status(401).json({ error: 'Invalid or expired token' });
      return;
    }

    console.log(`Valid upload token for ${tokenData.fullFilepath}`);

    if (tokenData.operation !== 'upload') {
      res.status(403).json({ error: 'Invalid token operation' });
      return;
    }

    if (!isInsideStoragePath(devServerConfig.fileStorageConfig.storagePath, tokenData.fullFilepath)) {
      res.status(403).json({ error: 'Token path is outside the storage root' });
      return;
    }

    if (!buffer || buffer.length === 0) {
      res.status(400).json({ error: 'No file body received' });
      return;
    }

    await delayForAction(devServerConfig.delay, FileActionType.GenerateTemporaryUploadSecureUrl);

    await ensureParentDirectoryExists(tokenData.fullFilepath);
    await fs.writeFile(tokenData.fullFilepath, buffer);

    // Mirror real S3: persist the PUT's Content-Type / Content-Disposition as the sidecar the
    // secure-download endpoint reads, so an inline-uploaded PDF previews instead of force-downloading.
    const meta: { mimetype?: string; contentDisposition?: string } = {};
    if (objectMetadata?.mimetype) {
      meta.mimetype = objectMetadata.mimetype;
    }
    if (objectMetadata?.contentDisposition) {
      meta.contentDisposition = objectMetadata.contentDisposition;
    }
    if (meta.mimetype || meta.contentDisposition) {
      await fs.writeFile(`${tokenData.fullFilepath}.qpqmeta.json`, JSON.stringify(meta));
    }

    res.json({
      success: true,
      message: 'File uploaded successfully',
      filepath: tokenData.fullFilepath,
      size: buffer.length,
    });
  };

  // Secure upload endpoint: PUT with raw body (matches S3 presigned PUT contract). S3 takes the body
  // as-is whatever the Content-Type says, including when there is none, so read it raw for every
  // request: a type pattern such as '*/*' would skip a PUT that sends no Content-Type and leave
  // req.body as an empty object.
  app.put('/secure-upload', express.raw({ type: () => true, limit: '500mb' }), async (req: Request, res: Response): Promise<void> => {
    try {
      const body = Buffer.isBuffer(req.body) ? req.body : undefined;
      await writeUploadFromToken(req.query.token as string, body, res, {
        mimetype: req.headers['content-type'],
        contentDisposition: req.headers['content-disposition'],
      });
    } catch (error) {
      console.error('Error in secure-upload (PUT):', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Secure upload endpoint: POST with a multipart body, kept for clients that cannot send a raw PUT.
  app.post('/secure-upload', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }
      await writeUploadFromToken(req.query.token as string, req.file.buffer, res, {
        mimetype: req.file.mimetype,
      });
    } catch (error) {
      console.error('Error in secure-upload (POST):', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Start the server
  const httpServer = app.listen(port, () => {
    const fullStoragePath = path.join(devServerConfig.runtimePath, devServerConfig.fileStorageConfig.storagePath);
    console.log(`QPQ File Storage Server listening on port ${port}`);
    console.log(`Runtime path: ${devServerConfig.runtimePath}`);
    console.log(`Storage base path: ${fullStoragePath}`);
  });

  // An upload in flight is a file half written; let it land before the watcher
  // and the stores are torn down.
  return () => closeHttpServerGracefully(httpServer);
};
