/**
 * The first path segment of a storage drive CDN's links (`defineStorageDriveCdn`): which door a link
 * goes through. The segment is stripped before the request reaches the bucket, so it is never part of a file's key.
 * Values are in every link handed out, so a member's value must never change.
 */
export enum StorageDriveCdnLinkDoor {
  /** Reads a file: GET and HEAD. */
  Download = 'download',
  /** Writes a file: PUT. */
  Upload = 'upload',
}
