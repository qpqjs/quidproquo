import { SignedInPanelProps } from '../types/SignedInPanelProps';
import { ChangePasswordForm } from './ChangePasswordForm';

/** Who is signed in, and the way out. */
export const SignedInPanel = ({ user, usedPassword, onChangePassword, onSignOut }: SignedInPanelProps) => (
  <section className="login__panel">
    <h1>You are logged in</h1>
    <p className="login__user">{user.name ?? user.email ?? user.userId}</p>
    {user.name && user.email && <p className="login__email">{user.email}</p>}

    <button onClick={() => onSignOut()} type="button">
      Log out
    </button>

    {usedPassword && (
      <details className="login__details">
        <summary>Change password</summary>
        <ChangePasswordForm onChangePassword={onChangePassword} />
      </details>
    )}
  </section>
);
