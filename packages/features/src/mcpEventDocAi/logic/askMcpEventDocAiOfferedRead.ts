import { askConfigGetGlobal, AskResponse } from '@qpqjs/core';

import { EVENT_DOC_AI_SET_CHAT_NAME_TOOL_NAME } from '../../eventDocAi/constants/eventDocAiSetChatNameToolName';
import { EventDocAiChatFileToolName } from '../../eventDocAi/models/EventDocAiChatFileToolName';
import { askMcpEventDocAiReadConfig } from '../actions/askMcpEventDocAiReadConfig';
import { MCP_EVENT_DOC_AI_EXCLUDED_TOOLS_GLOBAL } from '../constants/mcpEventDocAiExcludedToolsGlobal';
import { McpEventDocAi } from '../models/McpEventDocAi';
import { withoutMcpEventDocAiTools } from './withoutMcpEventDocAiTools';

/**
 * The service's eventDoc AIs with only the tools this toolset offers: its `excludeTools` removed, before any naming.
 * The tools every chat is given are never offered: outside a chat there is no chat to name and no chat files to read.
 */
export function* askMcpEventDocAiOfferedRead(): AskResponse<McpEventDocAi[]> {
  const eventDocAis = yield* askMcpEventDocAiReadConfig();
  const excludedToolNames = yield* askConfigGetGlobal<string[]>(MCP_EVENT_DOC_AI_EXCLUDED_TOOLS_GLOBAL);

  return withoutMcpEventDocAiTools(eventDocAis, [
    ...excludedToolNames,
    EVENT_DOC_AI_SET_CHAT_NAME_TOOL_NAME,
    ...Object.values(EventDocAiChatFileToolName),
  ]);
}
