import { ACCESS_TOKEN_DISPLAY_NAME_CLAIM } from '@qpqjs/core';

import { PreTokenGenerationV2TriggerEvent } from 'aws-lambda';
import { describe, expect, it } from 'vitest';

import { getCustomMessageTriggerEvent_preTokenGeneration } from './getCustomMessageTriggerEvent_preTokenGeneration';

const buildEvent = (userAttributes: Record<string, string>): PreTokenGenerationV2TriggerEvent =>
  ({
    version: '2',
    triggerSource: 'TokenGeneration_Authentication',
    region: 'eu-west-1',
    userPoolId: 'pool',
    userName: 'sub-1',
    callerContext: { awsSdkVersion: '1', clientId: 'client' },
    request: { userAttributes, groupConfiguration: { groupsToOverride: [], iamRolesToOverride: [] }, scopes: [] },
    response: { claimsAndScopeOverrideDetails: {} },
  }) as unknown as PreTokenGenerationV2TriggerEvent;

const handler = getCustomMessageTriggerEvent_preTokenGeneration();

describe('customMessageTriggerEvent_preTokenGeneration', () => {
  it('puts the email on the access token as the display name claim', async () => {
    const result = await handler(buildEvent({ sub: 'sub-1', email: 'joe@example.com' }));

    expect(result.response.claimsAndScopeOverrideDetails.accessTokenGeneration?.claimsToAddOrOverride).toEqual({
      [ACCESS_TOKEN_DISPLAY_NAME_CLAIM]: 'joe@example.com',
    });
    expect(ACCESS_TOKEN_DISPLAY_NAME_CLAIM).toBe('display_name');
  });

  it('adds no claim for a user with no email', async () => {
    const result = await handler(buildEvent({ sub: 'sub-1' }));

    expect(result.response.claimsAndScopeOverrideDetails.accessTokenGeneration).toBeUndefined();
  });
});
