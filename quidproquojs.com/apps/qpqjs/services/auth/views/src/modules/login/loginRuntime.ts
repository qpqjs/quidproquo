import { createQpqRuntimeDefinition } from '@qpqjs/web-react';

import { createInitialLoginState } from './logic/createInitialLoginState';
import { frontendLoginApi } from './frontendLoginApi';
import { loginReducer } from './loginReducer';

/** The login area. Nothing is loaded on arrival, because no session outlives the page. */
export const loginRuntime = createQpqRuntimeDefinition({
  uniqueName: 'qpqjs/auth/login',
  api: frontendLoginApi,
  initialState: createInitialLoginState(),
  reducer: loginReducer,
});
