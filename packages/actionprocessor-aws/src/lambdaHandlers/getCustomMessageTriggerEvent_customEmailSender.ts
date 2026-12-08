import { askProcessEvent, DynamicModuleLoader, QPQConfig, QpqRuntimeType } from '@qpqjs/core';

import { CustomEmailSenderTriggerEvent } from 'aws-lambda';

import { getCognitoCustomEmailSenderEventProcessor } from '../getActionProcessor';
import { askProcessCustomEmailSenderEvent } from '../getActionProcessor/core/event/cognito/customEmailSender/askProcessCustomEmailSenderEvent';
import { getBlankStorySession } from './helpers/getBlankStorySession';
import { getQpqLambdaRuntimeForEvent } from './helpers/getQpqLambdaRuntimeForEvent';
import { requireLambdaEnvironment } from './helpers/requireLambdaEnvironment';

/** The lambda a user pool calls with an encrypted code to email, when its user directory sends its own emails. */
export const getCustomMessageTriggerEvent_customEmailSender = (dynamicModuleLoader: DynamicModuleLoader, qpqConfig: QPQConfig) =>
  getQpqLambdaRuntimeForEvent<CustomEmailSenderTriggerEvent>(
    QpqRuntimeType.SEND_EMAIL_EVENT,
    getBlankStorySession,
    getCognitoCustomEmailSenderEventProcessor(requireLambdaEnvironment('userDirectoryName'), requireLambdaEnvironment('customSenderKeyArn')),
    dynamicModuleLoader,
    qpqConfig,
    () => askProcessCustomEmailSenderEvent as typeof askProcessEvent,
  );
