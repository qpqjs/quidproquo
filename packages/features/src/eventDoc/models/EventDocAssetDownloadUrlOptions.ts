/** What else an asset's short-lived download url should do. */
export type EventDocAssetDownloadUrlOptions = {
  /** The Cache-Control header the url answers with, such as 'no-store' to keep the asset out of browser and proxy caches. */
  cacheControl?: string;
};
