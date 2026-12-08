import { ErrorTypeEnum, EventActionType } from '@qpqjs/core';
import { resolveEventProcessor } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { getEventTransformResponseResultActionProcessor } from './getEventTransformResponseResultActionProcessor';

const event: any = { triggerSource: 'CustomEmailSender_ForgotPassword', request: {}, response: {} };

const getProcessor = () => resolveEventProcessor(getEventTransformResponseResultActionProcessor, EventActionType.TransformResponseResult);

describe('cognito/customEmailSender getEventTransformResponseResultActionProcessor', () => {
  it('hands the event back to the user pool when the email was sent', async () => {
    const processor = await getProcessor();

    const [response] = await processor({ eventParams: [event], qpqEventRecordResponses: [{ success: true, result: undefined }] });

    expect(response).toBe(event);
  });

  it("answers the send's own error when the email was not sent, so the lambda fails", async () => {
    const processor = await getProcessor();
    const record = { success: false, error: { errorType: ErrorTypeEnum.Timeout, errorText: 'mail server did not answer' } };

    const [response, error] = await processor({ eventParams: [event], qpqEventRecordResponses: [record] });

    expect(response).toBeUndefined();
    expect(error).toMatchObject({ errorType: ErrorTypeEnum.Timeout, errorText: 'mail server did not answer' });
  });

  it('answers an error when there is no record response', async () => {
    const processor = await getProcessor();

    const [, error] = await processor({ eventParams: [event], qpqEventRecordResponses: [] });

    expect(error?.errorType).toBe(ErrorTypeEnum.GenericError);
  });
});
