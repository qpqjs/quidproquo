/** What else a temporary link to a file should do. */
export type FileGenerateTemporarySecureUrlOptions = {
  // Makes the link download the file and save it under this name, whatever the file is called on the drive.
  // Without it the link serves the file as it was stored.
  downloadFilename?: string;
};
