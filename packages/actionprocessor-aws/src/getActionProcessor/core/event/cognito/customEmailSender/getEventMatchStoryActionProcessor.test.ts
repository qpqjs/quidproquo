import { defineUserDirectory, ErrorTypeEnum, EventActionType, QpqFunctionRuntime } from '@qpqjs/core';
import { buildTestQpqConfig, resolveEventProcessor } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { getEventMatchStoryActionProcessor } from './getEventMatchStoryActionProcessor';

const runtime: QpqFunctionRuntime = '/entry/email::sendEmail';

describe('cognito/customEmailSender getEventMatchStoryActionProcessor', () => {
  it("returns the user directory's email sender", async () => {
    const config = buildTestQpqConfig([defineUserDirectory('ud', { legacyPreferredUsernameEmail: false, emailSender: runtime })]);
    const processor = await resolveEventProcessor(getEventMatchStoryActionProcessor('ud'), EventActionType.MatchStory, config);

    const [match] = await processor({ qpqEventRecord: {} });

    expect(match).toEqual({ runtime });
  });

  it('answers NotFound when the user directory has no email sender', async () => {
    const config = buildTestQpqConfig([defineUserDirectory('ud', { legacyPreferredUsernameEmail: false })]);
    const processor = await resolveEventProcessor(getEventMatchStoryActionProcessor('ud'), EventActionType.MatchStory, config);

    const [, error] = await processor({ qpqEventRecord: {} });

    expect(error?.errorType).toBe(ErrorTypeEnum.NotFound);
  });
});
