import { AiToolMediaResponse, AiToolResponseType, isAiToolResponse, QPQBinaryData } from '@qpqjs/core';

import type { ToolResultPart } from 'ai';

import { toBedrockDocumentName } from './toBedrockDocumentName';

type ToolResultOutput = ToolResultPart['output'];

/** Reads a drive file for a prompt. Kept here, and not imported from toSdkMessages, which imports this file. */
type DriveFileResolver = (drive: string, filepath: string, scope?: string) => Promise<QPQBinaryData>;

// A bare value, as a tool written before the typed answers returns: words as words, anything else as its JSON.
const toBareOutput = (output: unknown): ToolResultOutput =>
  typeof output === 'string' ? { type: 'text', value: output } : { type: 'json', value: output as never };

const toMediaOutput = async (response: AiToolMediaResponse, resolveDriveFile: DriveFileResolver): Promise<ToolResultOutput> => {
  const files = await Promise.all(
    response.files.map(async (file) => {
      const binary = await resolveDriveFile(file.drive, file.filepath, file.scope);

      return {
        type: 'file' as const,
        data: { type: 'data' as const, data: binary.base64Data },
        mediaType: file.mediaType,
        filename: toBedrockDocumentName(file.filename ?? binary.filename),
      };
    }),
  );

  return { type: 'content', value: [...(response.text === undefined ? [] : [{ type: 'text' as const, text: response.text }]), ...files] };
};

/**
 * A tool's answer as the model is handed it. A typed answer (AiToolResponse) is handed over by its kind: words as
 * words, an object as its JSON, and for media each file is read from its drive here, at the moment the answer
 * goes to the model, so the bytes are never in an action payload, a stream part or a saved conversation. Anything
 * else is a bare value and is handed over as it always was.
 */
export const toToolResultOutput = async (output: unknown, resolveDriveFile: DriveFileResolver, isError = false): Promise<ToolResultOutput> => {
  if (isError) {
    return typeof output === 'string' ? { type: 'error-text', value: output } : { type: 'error-json', value: output as never };
  }

  if (!isAiToolResponse(output)) {
    return toBareOutput(output);
  }

  switch (output.type) {
    case AiToolResponseType.Text:
      return { type: 'text', value: output.text };

    case AiToolResponseType.Object:
      return { type: 'json', value: output.object as never };

    case AiToolResponseType.Media:
      return toMediaOutput(output, resolveDriveFile);
  }
};
