import { QPQConfig } from '../config';
import { DynamicModuleLoader } from './DynamicModuleLoader';
import { QPQError } from './ErrorTypeEnum';
import { QpqContext } from './QpqContextIdentifier';
import { QpqLogger } from './QpqLogger';
import { StorySession, StorySessionUpdater } from './StorySession';
import { StreamRegistry } from './StreamRegistry';

// Action ~ Think redux action
// They must have a type, and an optional payload
export type Action<T> = {
  type: string;
  payload?: T;

  returnErrors?: boolean;
  context?: QpqContext<any>;
  localContext?: QpqContext<any>;
};

// Result tuple ~ Either result or error
export type ActionProcessorResult<T> = [T?, QPQError?];

export type AsyncActionProcessorResult<T> = Promise<ActionProcessorResult<T>>;

// Action result ~ Either result or error
export type EitherActionResult<T> =
  | {
      success: true;
      result: T;
      error?: never;
    }
  | {
      success: false;
      result?: never;
      error: QPQError;
    };

// A function type ~ Processes an action and returns an ActionProcessorResult
export type ActionProcessor<TAction extends Action<any>, TReturn = any> = (
  payload: TAction['payload'],
  session: StorySession,
  actionProcessors: ActionProcessorList,
  logger: QpqLogger,
  updateSession: StorySessionUpdater,
  dynamicModuleLoader: DynamicModuleLoader,
  streamRegistry: StreamRegistry,
) => AsyncActionProcessorResult<TReturn>;

/**
 * The generator a story or `ask*` function returns. `TAction` is the action it yields to QPQ,
 * `TReturn` is what the function returns to the logic that called it, and `TQPQReturn` is what QPQ
 * hands back for each yielded action.
 */
export type ActionRequester<TAction extends Action<any>, TReturn = undefined, TQPQReturn = TReturn> = Generator<TAction, TReturn, TQPQReturn>;

/**
 * The action processors a runtime has, keyed by action type. The runtime looks up each action a
 * story yields here to find the processor that runs it.
 */
export type ActionProcessorList = {
  [key: string]: ActionProcessor<any, any>;
};

/**
 * Builds a list of action processors for a config. When the list is composed as a layer,
 * `baseActionProcessors` holds the processors of the layers under it, so an override can hand a call
 * it does not want to the processor it replaced. It is absent when there is no layer underneath.
 */
export type ActionProcessorListResolver = (
  qpqConfig: QPQConfig,
  dynamicModuleLoader: DynamicModuleLoader,
  baseActionProcessors?: ActionProcessorList,
) => Promise<ActionProcessorList>;

/**
 * Any story: a function that takes `TArgs` and returns a generator of actions. Used where the code
 * only needs to know it has a story, not which actions it yields or what it returns.
 */
export type AnyStory<TArgs extends Array<any> = Array<any>> = (...args: TArgs) => ActionRequester<Action<any>, any, any>;
