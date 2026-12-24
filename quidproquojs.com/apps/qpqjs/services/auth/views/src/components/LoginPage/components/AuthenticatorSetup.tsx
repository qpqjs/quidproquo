import { useEffect, useState } from 'react';
import { toDataURL } from 'qrcode';

import { AuthenticatorSetupProps } from '../types/AuthenticatorSetupProps';
import { getAuthenticatorUri } from '../utils/getAuthenticatorUri';

/** The QR code to scan with an authenticator app, and the same key as text. The code is drawn here, so the key goes nowhere else. */
export const AuthenticatorSetup = ({ email, secretCode }: AuthenticatorSetupProps) => {
  const [image, setImage] = useState<string>();

  useEffect(() => {
    toDataURL(getAuthenticatorUri(email, secretCode), { margin: 2, width: 200 }).then(setImage, () => setImage(undefined));
  }, [email, secretCode]);

  return (
    <>
      <p className="login__text">Scan this with an authenticator app, then enter the code it shows.</p>
      {image && <img alt="QR code for your authenticator app" className="login__qr" height={200} src={image} width={200} />}
      <p className="login__text">
        Or type in this key: <code>{secretCode}</code>
      </p>
    </>
  );
};
