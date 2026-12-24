import { requestWorkOs } from './utils/requestWorkOs';

/**
 * Has WorkOS email the user a password reset link. WorkOS answers the link's token too, which is dropped here: anyone
 * holding it can take over the account.
 */
export const forgotPassword = async (apiKey: string, email: string): Promise<void> => {
  await requestWorkOs<unknown>(apiKey, 'POST', '/user_management/password_reset', { email });
};
