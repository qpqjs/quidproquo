import { getCoreActionProcessor as getJsCoreActionProcessor, getPlatformActionProcessor } from '@qpqjs/actionprocessor-js';
import { ActionProcessorList, ActionProcessorListResolver, DynamicModuleLoader, QPQConfig } from '@qpqjs/core';

import { getDynamicFunctionsActionProcessor } from './dynamicFunctions';
import { getFileCopyPdfPagesActionProcessor, getFileExtractTextActionProcessor } from './file';
import { getInlineFunctionActionProcessor } from './inlineFunction';
import { getStreamActionProcessor } from './stream';
import { getUserScriptActionProcessor } from './userScript';

// The shared core processors (config, context, date, error, guid, log,
// math, network, platform, system, customActions) are owned by
// @qpqjs/actionprocessor-js. Node builds on top of js and only adds the
// processors that need a Node runtime (stream, inlineFunction, dynamicFunctions,
// userScript), and the one file action whose work is the same wherever the file is
// kept (extract text, which reads the bytes through the runtime's own file read).

export const getCoreActionProcessor: ActionProcessorListResolver = async (
  qpqConfig: QPQConfig,
  dynamicModuleLoader: DynamicModuleLoader,
): Promise<ActionProcessorList> => ({
  ...(await getJsCoreActionProcessor(qpqConfig, dynamicModuleLoader)),
  ...(await getPlatformActionProcessor('node')(qpqConfig, dynamicModuleLoader)),
  ...(await getStreamActionProcessor(qpqConfig, dynamicModuleLoader)),
  ...(await getInlineFunctionActionProcessor(qpqConfig, dynamicModuleLoader)),
  ...(await getDynamicFunctionsActionProcessor(qpqConfig, dynamicModuleLoader)),
  ...(await getFileCopyPdfPagesActionProcessor(qpqConfig, dynamicModuleLoader)),
  ...(await getFileExtractTextActionProcessor(qpqConfig, dynamicModuleLoader)),
  ...(await getUserScriptActionProcessor(qpqConfig, dynamicModuleLoader)),
});
