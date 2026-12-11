/**
 * What a local temporary file link carries: which file it is for, whether it downloads or uploads, and when it stops working.
 * It is signed and put in the link, so the file server can trust it when the link is opened.
 */
export type SecureUrlToken = {
  fullFilepath: string;
  operation: 'download' | 'upload';
  expiresAt: number;
  contentType?: string;
  // For a download: the name the link saves the file under, in place of the one it is stored with.
  downloadFilename?: string;
  // For a download: the Cache-Control header the link answers with.
  cacheControl?: string;
};
