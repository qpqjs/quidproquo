import {
  AiAssistantMessage,
  AiAssistantMessagePart,
  AiFilePart,
  AiMessage,
  AiToolMessage,
  AiToolResultPart,
  AiUserMessage,
  AiUserMessagePart,
  QPQBinaryData,
} from '@qpqjs/core';

import type { AssistantModelMessage, ModelMessage, ToolModelMessage, UserModelMessage } from 'ai';

import { toBedrockDocumentName } from './toBedrockDocumentName';
import { toToolResultOutput } from './toToolResultOutput';

export type AiDriveFileResolver = (drive: string, filepath: string, scope?: string) => Promise<QPQBinaryData>;

const mapFilePart = async (part: AiFilePart, resolveDriveFile: AiDriveFileResolver) => {
  if ('url' in part) {
    return {
      type: 'file' as const,
      data: new URL(part.url),
      mediaType: part.mediaType,
      filename: toBedrockDocumentName(part.filename),
    };
  }

  const binary = await resolveDriveFile(part.drive, part.filepath, part.scope);

  return {
    type: 'file' as const,
    data: binary.base64Data,
    mediaType: part.mediaType,
    filename: toBedrockDocumentName(part.filename ?? binary.filename),
  };
};

const mapUserPart = async (part: AiUserMessagePart, resolveDriveFile: AiDriveFileResolver) => {
  if (part.type === 'text') {
    return { type: 'text' as const, text: part.text };
  }

  return mapFilePart(part, resolveDriveFile);
};

const mapAssistantPart = async (part: AiAssistantMessagePart, resolveDriveFile: AiDriveFileResolver) => {
  switch (part.type) {
    case 'text':
      return { type: 'text' as const, text: part.text };
    case 'file':
      return mapFilePart(part, resolveDriveFile);
    case 'tool-call':
      return {
        type: 'tool-call' as const,
        toolCallId: part.toolCallId,
        toolName: part.toolName,
        input: part.input,
      };
    case 'reasoning':
      return {
        type: 'reasoning' as const,
        text: part.text,
        providerOptions: part.providerOptions as never,
      };
  }
};

const mapToolResult = async (part: AiToolResultPart, resolveDriveFile: AiDriveFileResolver) => ({
  type: 'tool-result' as const,
  toolCallId: part.toolCallId,
  toolName: part.toolName,
  output: await toToolResultOutput(part.output, resolveDriveFile, part.isError),
});

const mapUserMessage = async (message: AiUserMessage, resolveDriveFile: AiDriveFileResolver): Promise<UserModelMessage> => {
  if (typeof message.content === 'string') {
    return { role: 'user', content: message.content };
  }

  return { role: 'user', content: await Promise.all(message.content.map((part) => mapUserPart(part, resolveDriveFile))) };
};

const mapAssistantMessage = async (message: AiAssistantMessage, resolveDriveFile: AiDriveFileResolver): Promise<AssistantModelMessage> => {
  if (typeof message.content === 'string') {
    return { role: 'assistant', content: message.content };
  }

  return { role: 'assistant', content: await Promise.all(message.content.map((part) => mapAssistantPart(part, resolveDriveFile))) };
};

const mapToolMessage = async (message: AiToolMessage, resolveDriveFile: AiDriveFileResolver): Promise<ToolModelMessage> => ({
  role: 'tool',
  content: await Promise.all(message.content.map((part) => mapToolResult(part, resolveDriveFile))),
});

export const toSdkMessages = (messages: AiMessage[], resolveDriveFile: AiDriveFileResolver): Promise<ModelMessage[]> =>
  Promise.all(
    messages.map((message) => {
      switch (message.role) {
        case 'user':
          return mapUserMessage(message, resolveDriveFile);
        case 'assistant':
          return mapAssistantMessage(message, resolveDriveFile);
        case 'tool':
          return mapToolMessage(message, resolveDriveFile);
      }
    }),
  );
