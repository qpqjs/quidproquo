const ISSUER = 'quidproquo';

/** The address authenticator apps read from a QR code. */
export const getAuthenticatorUri = (email: string, secretCode: string): string =>
  `otpauth://totp/${encodeURIComponent(email ? `${ISSUER}:${email}` : ISSUER)}?secret=${encodeURIComponent(secretCode)}&issuer=${ISSUER}`;
