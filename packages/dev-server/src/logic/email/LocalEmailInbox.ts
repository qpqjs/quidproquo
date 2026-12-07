/**
 * A receiver the dev server can deliver to: mail for any address at `hosts`, and for each of
 * the exact `addresses` (its root addresses at the site root), lands in its drive.
 */
export type LocalEmailInbox = {
  serviceName: string;
  storageDriveName: string;
  hosts: string[];
  addresses: string[];
};
