import { ACCESS_TOKEN_DISPLAY_NAME_CLAIM } from '@qpqjs/core';

import { PreTokenGenerationV2TriggerEvent } from 'aws-lambda';

/**
 * Cognito pre token generation trigger (event version 2): puts the user's email on the access token
 * as the display name claim, so whoever reads the token can show a person without looking them up.
 * Runs on sign-in and on every refresh, so a changed email reaches the token at the next refresh.
 * A user with no email gets no claim, and the decoder falls back to the username. No qpq runtime
 * involved.
 */
const customMessageTriggerEvent_preTokenGeneration = async (event: PreTokenGenerationV2TriggerEvent): Promise<PreTokenGenerationV2TriggerEvent> => {
  const email = event.request.userAttributes.email;

  if (!email) {
    return event;
  }

  return {
    ...event,
    response: {
      ...event.response,
      claimsAndScopeOverrideDetails: {
        ...event.response.claimsAndScopeOverrideDetails,
        accessTokenGeneration: {
          ...event.response.claimsAndScopeOverrideDetails?.accessTokenGeneration,
          claimsToAddOrOverride: {
            ...event.response.claimsAndScopeOverrideDetails?.accessTokenGeneration?.claimsToAddOrOverride,
            [ACCESS_TOKEN_DISPLAY_NAME_CLAIM]: email,
          },
        },
      },
    },
  };
};

/** The pre token generation trigger handler; see customMessageTriggerEvent_preTokenGeneration. */
export const getCustomMessageTriggerEvent_preTokenGeneration = () => customMessageTriggerEvent_preTokenGeneration;
