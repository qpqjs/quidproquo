import { SignedInUser } from '@qpqjs/auth-models';
import { QPQJS_USER_DIRECTORY } from '@qpqjs/constants';
import { dynamicRoute } from '@qpqjs/features';
import {
  AskResponse,
  askUserDirectoryGetUserAttributesByUserId,
  askUserDirectoryReadAccessToken,
  HTTPEventResponse,
  qpqWebServerUtils,
} from 'quidproquo';

/** GET /v1/me: the signed in user. The route's own auth has already refused a bad access token. */
export const me = dynamicRoute(
  ['GET', '/me', 1, { routeAuthSettings: { userDirectoryName: QPQJS_USER_DIRECTORY } }],
  function* getSignedInUser(): AskResponse<HTTPEventResponse> {
    const { userId } = yield* askUserDirectoryReadAccessToken(QPQJS_USER_DIRECTORY, false);
    const { email, name } = yield* askUserDirectoryGetUserAttributesByUserId(QPQJS_USER_DIRECTORY, userId);

    const signedInUser: SignedInUser = { userId, email, name };

    return qpqWebServerUtils.toJsonEventResponse(signedInUser);
  },
);
