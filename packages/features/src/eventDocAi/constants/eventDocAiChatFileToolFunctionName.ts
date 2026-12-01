import { EventDocAiChatFileToolName } from '../models/EventDocAiChatFileToolName';

/**
 * The inline function behind one of a collection's chat file tools. Named per collection, like the function behind
 * setChatName, so a service with several chat collections declares no function twice.
 */
export const eventDocAiChatFileToolFunctionName = (storeName: string, tool: EventDocAiChatFileToolName): string =>
  `${storeName}AiChatFile${tool.charAt(0).toUpperCase()}${tool.slice(1)}`;
