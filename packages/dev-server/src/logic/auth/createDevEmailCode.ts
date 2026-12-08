import { randomInt } from 'crypto';

/**
 * Makes up a six digit code for an email sent locally, so the email reads like a deployed one.
 * Nothing checks it: the dev server accepts any code.
 */
export const createDevEmailCode = (): string => randomInt(0, 1000000).toString().padStart(6, '0');
