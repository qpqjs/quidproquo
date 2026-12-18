import { createSecureUrlToken } from '@qpqjs/actionprocessor-node';

import * as fs from 'fs/promises';
import * as net from 'net';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { DevServerPluginStop } from '../plugins/types/DevServerPluginStop';
import { fileStorageImplementation } from './fileStorageImplementation';

const SECRET = 'test-secret';

// A port nothing else is listening on.
const freePort = (): Promise<number> =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, () => {
      const { port } = server.address() as net.AddressInfo;
      server.close(() => resolve(port));
    });
  });

describe('fileStorageImplementation secure upload', () => {
  let storagePath: string;
  let port: number;
  let stop: DevServerPluginStop;

  const uploadUrl = (filepath: string) => {
    const token = createSecureUrlToken({ fullFilepath: filepath, operation: 'upload', expiresAt: Date.now() + 60_000 }, SECRET);
    return `http://localhost:${port}/secure-upload?token=${encodeURIComponent(token)}`;
  };

  beforeAll(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    storagePath = await fs.mkdtemp(path.join(os.tmpdir(), 'qpq-file-storage-'));
    port = await freePort();
    // runtimePath must be set: the server joins it onto the storage path when it starts listening, outside any test.
    const devServerConfig = {
      runtimePath: '',
      fileStorageConfig: { storagePath, secureUrlPort: port, secureUrlPublicPort: port, secureUrlHost: 'localhost', secureUrlSecret: SECRET },
    } as any;
    stop = await fileStorageImplementation(devServerConfig);
    // It starts listening in the background; wait until it answers.
    const isHealthy = () =>
      fetch(`http://localhost:${port}/health`)
        .then((r) => r.ok)
        .catch(() => false);
    await vi.waitFor(async () => expect(await isHealthy()).toBe(true), { timeout: 2500, interval: 50 });
  });

  afterAll(async () => {
    await stop?.();
    await fs.rm(storagePath, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('refuses an upload token whose path is outside the storage root', async () => {
    const outside = path.join(os.tmpdir(), 'qpq-escape-' + Date.now(), 'pwned.txt');
    const response = await fetch(uploadUrl(outside), { method: 'PUT', body: 'x' });

    expect(response.status).toBe(403);
    await expect(fs.access(outside)).rejects.toBeDefined();
  });

  it('refuses a download token whose path is outside the storage root', async () => {
    const token = createSecureUrlToken({ fullFilepath: '/etc/hosts', operation: 'download', expiresAt: Date.now() + 60_000 }, SECRET);
    const response = await fetch(`http://localhost:${port}/secure-download?token=${encodeURIComponent(token)}`);

    expect(response.status).toBe(403);
  });

  it('stores the exact bytes of a PUT that sends no Content-Type, as S3 does', async () => {
    const filepath = path.join(storagePath, 'uploads', 'no-type.json');
    const bytes = Buffer.from('{"bundle":true,"n":1}');

    const response = await fetch(uploadUrl(filepath), { method: 'PUT', body: bytes });

    expect(response.status).toBe(200);
    expect(await fs.readFile(filepath)).toEqual(bytes);
    await expect(fs.stat(`${filepath}.qpqmeta.json`)).rejects.toThrow();
  });

  it('stores a JSON body byte for byte (not re-serialised) and remembers its Content-Type', async () => {
    const filepath = path.join(storagePath, 'uploads', 'typed.json');
    const bytes = Buffer.from('{ "spaced" :  "as sent" }');

    const response = await fetch(uploadUrl(filepath), { method: 'PUT', headers: { 'content-type': 'application/json' }, body: bytes });

    expect(response.status).toBe(200);
    expect(await fs.readFile(filepath)).toEqual(bytes);
    expect(JSON.parse(await fs.readFile(`${filepath}.qpqmeta.json`, 'utf8'))).toEqual({ mimetype: 'application/json' });
  });

  it('stores binary bodies unchanged', async () => {
    const filepath = path.join(storagePath, 'uploads', 'binary.bin');
    const bytes = Buffer.from([0, 255, 16, 128, 10, 13]);

    const response = await fetch(uploadUrl(filepath), { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: bytes });

    expect(response.status).toBe(200);
    expect(await fs.readFile(filepath)).toEqual(bytes);
  });

  it('refuses a PUT with no body', async () => {
    const response = await fetch(uploadUrl(path.join(storagePath, 'uploads', 'empty.json')), { method: 'PUT' });

    expect(response.status).toBe(400);
  });

  it('refuses a PUT with a bad token', async () => {
    const response = await fetch(`http://localhost:${port}/secure-upload?token=not-a-token`, { method: 'PUT', body: Buffer.from('x') });

    expect(response.status).toBe(401);
  });

  /** Sends a multipart POST to the upload endpoint, with the given parts. */
  const postForm = (filepath: string, form: FormData) => fetch(uploadUrl(filepath), { method: 'POST', body: form });

  it('stores the bytes of a multipart POST and remembers the type of its file part', async () => {
    const filepath = path.join(storagePath, 'uploads', 'posted.json');
    const bytes = Buffer.from('{ "posted" :  "as sent" }');
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: 'application/json' }), 'anything.json');

    const response = await postForm(filepath, form);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, filepath, size: bytes.length });
    expect(await fs.readFile(filepath)).toEqual(bytes);
    expect(JSON.parse(await fs.readFile(`${filepath}.qpqmeta.json`, 'utf8'))).toEqual({ mimetype: 'application/json' });
  });

  it('stores a binary multipart file unchanged, with other fields sent beside it', async () => {
    const filepath = path.join(storagePath, 'uploads', 'posted.bin');
    const bytes = Buffer.from([0, 255, 16, 128, 10, 13, 45, 45, 0]);
    const form = new FormData();
    form.append('note', 'sent before the file');
    form.append('file', new Blob([bytes], { type: 'application/octet-stream' }), 'posted.bin');

    const response = await postForm(filepath, form);

    expect(response.status).toBe(200);
    expect(await fs.readFile(filepath)).toEqual(bytes);
  });

  it('stores a multipart file of several megabytes, as no size limit is set', async () => {
    const filepath = path.join(storagePath, 'uploads', 'posted-large.bin');
    const bytes = Buffer.alloc(3 * 1024 * 1024, 7);
    const form = new FormData();
    form.append('file', new Blob([bytes]), 'large.bin');

    const response = await postForm(filepath, form);

    expect(response.status).toBe(200);
    expect((await fs.readFile(filepath)).equals(bytes)).toBe(true);
  });

  it('refuses a multipart POST that has no file part', async () => {
    const filepath = path.join(storagePath, 'uploads', 'no-file.json');
    const form = new FormData();
    form.append('note', 'fields only');

    const response = await postForm(filepath, form);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'No file uploaded' });
    await expect(fs.access(filepath)).rejects.toBeDefined();
  });

  it('refuses a POST that is not multipart', async () => {
    const filepath = path.join(storagePath, 'uploads', 'not-multipart.json');

    const response = await fetch(uploadUrl(filepath), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });

    expect(response.status).toBe(400);
    await expect(fs.access(filepath)).rejects.toBeDefined();
  });

  it('refuses a file sent under any field name but "file", and stores nothing', async () => {
    const filepath = path.join(storagePath, 'uploads', 'wrong-field.json');
    const form = new FormData();
    form.append('attachment', new Blob(['x']), 'x.txt');

    const response = await postForm(filepath, form);

    expect(response.status).toBe(500);
    await expect(fs.access(filepath)).rejects.toBeDefined();
  });

  it('refuses a second file part, and stores nothing', async () => {
    const filepath = path.join(storagePath, 'uploads', 'two-files.json');
    const form = new FormData();
    form.append('file', new Blob(['one']), 'one.txt');
    form.append('file', new Blob(['two']), 'two.txt');

    const response = await postForm(filepath, form);

    expect(response.status).toBe(500);
    await expect(fs.access(filepath)).rejects.toBeDefined();
  });

  it('refuses a multipart POST with a bad token', async () => {
    const form = new FormData();
    form.append('file', new Blob(['x']), 'x.txt');

    const response = await fetch(`http://localhost:${port}/secure-upload?token=not-a-token`, { method: 'POST', body: form });

    expect(response.status).toBe(401);
  });

  it('refuses a multipart POST whose token path is outside the storage root', async () => {
    const outside = path.join(os.tmpdir(), 'qpq-escape-' + Date.now(), 'posted.txt');
    const form = new FormData();
    form.append('file', new Blob(['x']), 'x.txt');

    const response = await postForm(outside, form);

    expect(response.status).toBe(403);
    await expect(fs.access(outside)).rejects.toBeDefined();
  });
});
