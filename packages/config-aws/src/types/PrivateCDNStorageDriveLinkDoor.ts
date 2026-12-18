/**
 * The first path segment of a private CDN web entry's links (`privateCDNForStorageDriveLinks`): which door a link
 * goes through. The segment is stripped before the request reaches the bucket, so it is never part of a file's key.
 * Values are in every link handed out, so a member's value must never change.
 */
export enum PrivateCDNStorageDriveLinkDoor {
  /** Reads a file: GET and HEAD. */
  Download = 'download',
  /** Writes a file: PUT. */
  Upload = 'upload',
}
