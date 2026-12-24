import { buildEffectReducer } from '@qpqjs/core';

import { LoginEffect } from './effects/LoginEffect';
import { LoginEffects } from './effects/LoginEffects';
import { clear } from './stateUpdaters/clear';
import { fail } from './stateUpdaters/fail';
import { refuseCode } from './stateUpdaters/refuseCode';
import { setChallenge } from './stateUpdaters/setChallenge';
import { setTokens } from './stateUpdaters/setTokens';
import { setUser } from './stateUpdaters/setUser';
import { start } from './stateUpdaters/start';
import { LoginState } from './types/LoginState';

/** Applies login effects to the login state. */
export const loginReducer = buildEffectReducer<LoginState, LoginEffects>({
  [LoginEffect.Start]: start,
  [LoginEffect.SetChallenge]: setChallenge,
  [LoginEffect.RefuseCode]: refuseCode,
  [LoginEffect.SetTokens]: setTokens,
  [LoginEffect.SetUser]: setUser,
  [LoginEffect.Fail]: fail,
  [LoginEffect.Clear]: clear,
});
