import { LoginClearEffect } from './LoginClearEffect';
import { LoginFailEffect } from './LoginFailEffect';
import { LoginSetTokensEffect } from './LoginSetTokensEffect';
import { LoginSetUserEffect } from './LoginSetUserEffect';
import { LoginStartEffect } from './LoginStartEffect';

/** Every login effect. */
export type LoginEffects = LoginStartEffect | LoginSetTokensEffect | LoginSetUserEffect | LoginFailEffect | LoginClearEffect;
