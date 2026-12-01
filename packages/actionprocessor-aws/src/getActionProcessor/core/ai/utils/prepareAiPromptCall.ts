import { qpqConfigAwsUtils } from '@qpqjs/config-aws';
import {
  ActionProcessorList,
  AiDataRegion,
  AiModel,
  askInlineFunctionExecute,
  createImplementationRuntime,
  DynamicModuleLoader,
  ErrorTypeEnum,
  generateUuid,
  QPQConfig,
  qpqCoreUtils,
  QpqLogger,
  StorySession,
  StreamRegistry,
} from '@qpqjs/core';

import type { ToolSet } from 'ai';
import { jsonSchema } from 'ai';
import { createAmazonBedrock } from '@ai-sdk/amazon-bedrock';

import { createDriveFileResolver } from './createDriveFileResolver';
import { resolveBedrockModel } from './resolveBedrockModel';
import { toToolResultOutput } from './toToolResultOutput';

export type PrepareAiPromptCallPayload = {
  model: AiModel;
  aiName?: string;
};

type BedrockProvider = ReturnType<typeof createAmazonBedrock>;
type BedrockLanguageModel = ReturnType<BedrockProvider>;

export type PrepareAiPromptCallResult =
  // `kind` names the entry of the calling action's error catalog, since prompt and stream share this step.
  | { error: { kind: 'NotFound' | 'NotImplemented'; message: string } }
  // `region` is where the model's profile runs, which sets its price.
  | { model: BedrockLanguageModel; region: AiDataRegion; tools: ToolSet | undefined };

export const prepareAiPromptCall = (
  qpqConfig: QPQConfig,
  payload: PrepareAiPromptCallPayload,
  session: StorySession,
  actionProcessorList: ActionProcessorList,
  logger: QpqLogger,
  dynamicModuleLoader: DynamicModuleLoader,
  streamRegistry?: StreamRegistry,
): PrepareAiPromptCallResult => {
  const region = qpqConfigAwsUtils.getApplicationModuleDeployRegion(qpqConfig);
  const bedrock = createAmazonBedrock({ region });

  const resolved = resolveBedrockModel(payload.model);
  if (!resolved) {
    return { error: { kind: 'NotImplemented', message: `Unsupported AI model: ${payload.model}` } };
  }

  const aiTools: ToolSet = {};

  if (payload.aiName) {
    const aiConfigs = qpqCoreUtils.getAllAiConfigs(qpqConfig);
    const aiConfig = aiConfigs.find((c) => c.aiName === payload.aiName);

    if (!aiConfig) {
      return { error: { kind: 'NotFound', message: `AI config not found: ${payload.aiName}` } };
    }

    // Runs the tool's inline-function executor as its own story.
    const createToolExecute = (toolName: string, executor: string) => async (args: unknown) => {
      const resolveStory = createImplementationRuntime(
        qpqConfig,
        [`AI Tool: ${toolName}`],
        () => new Date().toISOString(),
        generateUuid,
        session,
        actionProcessorList,
        logger,
        dynamicModuleLoader,
        streamRegistry,
      );

      const storyResult = await resolveStory(askInlineFunctionExecute, [executor, args]);

      if (storyResult.error) {
        throw new Error(storyResult.error.errorText);
      }

      return storyResult.result;
    };

    const resolveDriveFile = createDriveFileResolver(qpqConfig, session, actionProcessorList, logger, dynamicModuleLoader, streamRegistry);

    for (const toolDef of aiConfig.tools) {
      aiTools[toolDef.name] = {
        description: toolDef.description,
        inputSchema: jsonSchema(toolDef.inputSchema),
        // A tool without an executor is client-side: the AI SDK emits the tool call
        // but has nothing to run, so the loop halts with the call unresolved and the
        // client answers it out-of-band (see AiToolDefinition.executor).
        ...(toolDef.executor
          ? {
              execute: createToolExecute(toolDef.name, toolDef.executor),
              // Hands the answer to the model by its kind; for a media answer, its files are read from their drive here.
              toModelOutput: ({ output }: { output: unknown }) => toToolResultOutput(output, resolveDriveFile),
            }
          : {}),
      };
    }
  }

  return {
    model: bedrock(resolved.modelId),
    region: resolved.region,
    tools: Object.keys(aiTools).length > 0 ? aiTools : undefined,
  };
};
