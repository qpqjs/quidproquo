// federated.export: This file will be exported using module federation

import { QpqStoreProvider } from '@qpqjs/web-react';

import { LoginScreen } from './components/LoginScreen';
import './login.css';

/**
 * The login page. It brings its own store, as nothing else on the site has state to share. The store is not named for the
 * browser's dev tools, because it holds tokens.
 */
export const LoginPage = () => (
  <QpqStoreProvider>
    <LoginScreen />
  </QpqStoreProvider>
);
