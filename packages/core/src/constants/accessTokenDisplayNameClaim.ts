/**
 * The access token claim holding the user's display name (their email). A user directory's pre token
 * generation trigger adds it on AWS, and the dev server adds it to its own tokens. Decoders read it
 * into DecodedAccessToken.displayName, falling back to the username when a token has none.
 */
export const ACCESS_TOKEN_DISPLAY_NAME_CLAIM = 'display_name';
