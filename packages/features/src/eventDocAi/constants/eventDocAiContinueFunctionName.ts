/**
 * The service function a chat turn hands itself to before the runtime deadline. One per defineEventDocAi instance,
 * keyed like the queue. Kept short: a deployed function's name also carries the application, service and environment,
 * and the platform caps the whole name (64 characters on AWS Lambda).
 */
export const eventDocAiContinueFunctionName = (storeName: string): string => `${storeName}AiContinue`;
