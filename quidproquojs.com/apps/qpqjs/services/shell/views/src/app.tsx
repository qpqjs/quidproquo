import { LandingPage } from '@qpqjs/design-service-views/LandingPage';

import { lazy, memo, Suspense } from 'react';

// Fetched only when someone opens it, so the home page never waits for, or breaks with, the auth service's views.
const LoginPage = lazy(async () => ({ default: (await import('@qpqjs/auth-service-views/LoginPage')).LoginPage }));

const AppComponent = () =>
  window.location.pathname.replace(/\/$/, '') === '/login' ? (
    <Suspense fallback={null}>
      <LoginPage />
    </Suspense>
  ) : (
    <LandingPage />
  );

export const App = memo(AppComponent);
