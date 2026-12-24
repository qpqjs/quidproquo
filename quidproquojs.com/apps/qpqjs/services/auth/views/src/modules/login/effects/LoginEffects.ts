import { LoginClearEffect } from './LoginClearEffect';
import { LoginFailEffect } from './LoginFailEffect';
import { LoginRefuseCodeEffect } from './LoginRefuseCodeEffect';
import { LoginSetChallengeEffect } from './LoginSetChallengeEffect';
import { LoginSetTokensEffect } from './LoginSetTokensEffect';
import { LoginSetUserEffect } from './LoginSetUserEffect';
import { LoginStartEffect } from './LoginStartEffect';

/** Every login effect. */
export type LoginEffects =
  LoginStartEffect | LoginSetChallengeEffect | LoginRefuseCodeEffect | LoginSetTokensEffect | LoginSetUserEffect | LoginFailEffect | LoginClearEffect;
