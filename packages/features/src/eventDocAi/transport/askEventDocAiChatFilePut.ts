import { askNetworkRequest, AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

/** PUTs a file's bytes at the link it was given. The Content-Type must be the media type the link was asked for with. */
export function* askEventDocAiChatFilePut(uploadUrl: string, file: File, mediaType: string): AskResponse<void> {
  const response = yield* askNetworkRequest('PUT', uploadUrl, {
    body: file,
    headers: { 'Content-Type': mediaType },
    responseType: 'text',
  });

  if (response.status < 200 || response.status >= 300) {
    return yield* askThrowError(ErrorTypeEnum.GenericError, `The upload failed (${response.status}).`);
  }
}
