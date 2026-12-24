/** A login that got past the password and waits for a second factor. `expiresAt` is in milliseconds. */
type WorkOsPendingLoginBase = {
  pendingToken: string;
  expiresAt: number;
};

/** Waits for a code from an authenticator app. */
export type WorkOsPendingChallenge = WorkOsPendingLoginBase & { challengeId: string };

/** Waits for the user to set up an authenticator app, which they must do before they can log in. */
export type WorkOsPendingEnrolment = WorkOsPendingLoginBase & { enrolUserId: string };

/**
 * What a login's `session` value holds. The two kinds are kept apart so that a login waiting for a code can never be
 * used to add another authenticator to the account.
 */
export type WorkOsPendingLogin = WorkOsPendingChallenge | WorkOsPendingEnrolment;
