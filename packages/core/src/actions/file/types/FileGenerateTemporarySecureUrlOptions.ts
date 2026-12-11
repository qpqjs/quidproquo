/** What else a temporary link to a file should do. */
export type FileGenerateTemporarySecureUrlOptions = {
  // Makes the link download the file and save it under this name, whatever the file is called on the drive.
  // Without it the link serves the file as it was stored.
  downloadFilename?: string;
  // The Cache-Control header the link answers with, such as 'no-store' to keep the file out of browser and proxy
  // caches. Without it the link answers with whatever the file was stored with.
  cacheControl?: string;
};
