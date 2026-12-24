import { AuthenticateUserResponse, HTTPNetworkResponse, Nullable, QPQError } from '@qpqjs/core';

/** What came back from a step of signing in: tokens, another step, an error, or nothing. */
export type LoginResponse = Nullable<HTTPNetworkResponse<AuthenticateUserResponse & Partial<QPQError>>>;
