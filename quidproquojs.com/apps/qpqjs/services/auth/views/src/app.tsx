import { memo } from 'react';

import { LoginPage } from './components/LoginPage/LoginPage';

const AppComponent = () => <LoginPage />;

export const App = memo(AppComponent);
