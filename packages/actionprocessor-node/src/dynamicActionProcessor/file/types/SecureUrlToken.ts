export type SecureUrlToken = {
  fullFilepath: string;
  operation: 'download' | 'upload';
  expiresAt: number;
  contentType?: string;
  // For a download: the name the link saves the file under, in place of the one it is stored with.
  downloadFilename?: string;
};
