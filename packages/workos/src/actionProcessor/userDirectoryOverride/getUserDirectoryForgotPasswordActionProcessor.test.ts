import { askUserDirectoryForgotPassword } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryForgotPasswordActionProcessor } from './getUserDirectoryForgotPasswordActionProcessor';

const forgot = () =>
  invokeWorkOsProcessor(getUserDirectoryForgotPasswordActionProcessor, askUserDirectoryForgotPassword, {
    userDirectoryName: 'users',
    username: 'someone@example.org',
  });

describe('getUserDirectoryForgotPasswordActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks WorkOS for a reset, and never answers the reset token', async () => {
    const fetchMock = stubWorkOsApi({ body: { password_reset_token: 'reset_1', password_reset_url: 'https://x.test?token=reset_1' } });

    const answer = await forgot();

    expect(answer[0]).toEqual({ attributeName: 'email', deliveryMedium: 'EMAIL', destination: 's***@e***' });
    expect(JSON.stringify(answer)).not.toContain('reset_1');
    expect(getWorkOsRequest(fetchMock).body).toEqual({ email: 'someone@example.org' });
  });

  it('answers the same for an email nobody has', async () => {
    stubWorkOsApi({ body: {} }, { status: 404, body: { code: 'entity_not_found' } });

    expect(await forgot()).toEqual(await forgot());
  });

  it('says when there were too many', async () => {
    stubWorkOsApi({ status: 429 });

    expect((await forgot())[1]?.errorType).toBe(askUserDirectoryForgotPassword.errorType.LimitExceeded);
  });
});
