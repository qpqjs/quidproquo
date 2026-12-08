import { userDirectoryEmailImplementation } from '../implementations/userDirectoryEmailImplementation';
import { DevServerPlugin } from './types/DevServerPlugin';

/** Runs a user directory's send function when the directory has a code to email. */
export const userDirectoryEmailPlugin: DevServerPlugin = {
  name: 'user directory emails',
  start: userDirectoryEmailImplementation,
};
