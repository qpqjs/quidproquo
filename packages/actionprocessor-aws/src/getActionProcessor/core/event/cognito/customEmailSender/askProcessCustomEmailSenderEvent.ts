import {
  ActionOf,
  askEventGetRecordsBase,
  askMapParallel,
  askOverrideActions,
  askProcessEvent,
  askRedactString,
  AskResponse,
  EventActionType,
} from '@qpqjs/core';

import { EventInput, EventOutput, InternalEventOutput, InternalEventRecord, MatchResult } from './types';

/**
 * Reads the event's records as usual, then marks each record's code as sensitive, so the log
 * redaction removes it from every string in this run's log (the read's own result included).
 */
function* askGetRecordsAndRedactCodes(action: ActionOf<typeof askEventGetRecordsBase>): AskResponse<InternalEventRecord[]> {
  const records: InternalEventRecord[] = yield action;

  yield* askMapParallel(records, function* askRedactRecordCode(record) {
    return yield* askRedactString(record.code);
  });

  return records;
}

/**
 * The process-event story for a custom email sender lambda: the usual story, with every code it
 * reads marked as redacted before the user directory's emailSender function runs. That function
 * runs inside this story, so its own log entries are covered too.
 */
export function* askProcessCustomEmailSenderEvent(...eventArguments: EventInput): AskResponse<EventOutput> {
  return yield* askOverrideActions(
    askProcessEvent<EventInput, InternalEventRecord, InternalEventOutput, MatchResult, EventOutput>(...eventArguments),
    {
      [EventActionType.GetRecords]: askGetRecordsAndRedactCodes,
    },
  );
}
