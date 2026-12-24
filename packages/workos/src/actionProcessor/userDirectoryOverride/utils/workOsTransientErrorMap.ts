import { actionResultError, ErrorTypeEnum, transientErrorMap } from '@qpqjs/core';

/** The error map entries for a WorkOS that is busy or unwell. Pass the action's own throttle error where it has one. */
export const workOsTransientErrorMap = (throttledErrorType: string = ErrorTypeEnum.OutOfResources): ReturnType<typeof transientErrorMap> => ({
  ...transientErrorMap(),
  WorkOsHttp429: () => actionResultError(throttledErrorType, 'Too many attempts, please try again later'),
  ...Object.fromEntries(
    [408, 500, 502, 503, 504].map((status) => [
      `WorkOsHttp${status}`,
      () => actionResultError(ErrorTypeEnum.OutOfResources, `WorkOS is unavailable, retry [${status}].`),
    ]),
  ),
});
