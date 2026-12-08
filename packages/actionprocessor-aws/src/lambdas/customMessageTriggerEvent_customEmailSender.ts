import { getCustomMessageTriggerEvent_customEmailSender } from '../lambdaHandlers';
import { dynamicModuleLoader } from './dynamicModuleLoader';
import { getQpqConfig } from './lambda-utils';

export const customMessageTriggerEvent_customEmailSender = getCustomMessageTriggerEvent_customEmailSender(dynamicModuleLoader, getQpqConfig());
