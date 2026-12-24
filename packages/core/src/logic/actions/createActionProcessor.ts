import { QPQConfig } from '../../config';
import { ActionProcessorList, ActionProcessorListResolver } from '../../types/Action';
import { AnyActionRequesterFunction, ProcessorFor } from '../../types/ActionRequesterFunction';
import { DynamicModuleLoader } from '../../types/DynamicModuleLoader';

/**
 * Builds the single-entry processor map from the requester itself, so the registration
 * key can never drift from the action type the requester yields, and the processor's
 * payload and return types are checked against the requester's. `getProcessor` is also given the
 * processors this one is layered over, when there are any.
 */
export const createActionProcessor =
  <TRequester extends AnyActionRequesterFunction>(
    requester: TRequester,
    getProcessor: (
      qpqConfig: QPQConfig,
      dynamicModuleLoader: DynamicModuleLoader,
      baseActionProcessors?: ActionProcessorList,
    ) => ProcessorFor<TRequester> | Promise<ProcessorFor<TRequester>>,
  ): ActionProcessorListResolver =>
  async (qpqConfig, dynamicModuleLoader, baseActionProcessors) => ({
    [requester.actionType]: await getProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors),
  });
