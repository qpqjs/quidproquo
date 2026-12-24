import { askLoginRefresh } from './logic/askLoginRefresh';
import { askLoginSignIn } from './logic/askLoginSignIn';
import { askLoginSignOut } from './logic/askLoginSignOut';

/** What the login page can do. */
export const frontendLoginApi = {
  askLoginRefresh,
  askLoginSignIn,
  askLoginSignOut,
};
