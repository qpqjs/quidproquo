import { AskResponse, Nullable, QpqIsoDateTime } from '@qpqjs/core';

import { askEventDocEventListAll } from '../data/askEventDocEventListAll';
import { askEventDocList } from '../data/askEventDocList';
import { EventDocServerEventAppendOptions } from '../logic/askEventDocAppendServerEvent';
import {
  EventDocAssetDownloadUrl,
  EventDocAssetDownloadUrlOptions,
  EventDocAssetRef,
  EventDocAssetUploadUrl,
  EventDocDocumentStateAtEvent,
  EventDocEvent,
  EventDocEventActor,
  EventDocSummary,
  EventDocVersionState,
} from '../models';

/**
 * A doc type's generic verbs bound to its collection: every call establishes the store context itself,
 * so callers never provide it by hand. Built by createEventDocBackend in service code only. `TState` is the
 * folded document type, inferred from the definition's `document` view; a backend built from the erased
 * functions surface reads `unknown`.
 */
export type EventDocBackend<TState = unknown> = {
  askGetByIdOrThrow: (id: string) => AskResponse<EventDocSummary>;
  askGetIdByCode: (code: string, ownerUserId?: string) => AskResponse<Nullable<string>>;
  askGetByCodeOrCreate: (code: string, name: string, actor: EventDocEventActor, ownerUserId?: string) => AskResponse<EventDocSummary>;
  askList: (options?: Parameters<typeof askEventDocList>[0]) => AskResponse<EventDocSummary[]>;
  askCreate: (name: string, code: string, actor: EventDocEventActor) => AskResponse<EventDocSummary>;
  askEventListAll: (modelId: string, options?: Parameters<typeof askEventDocEventListAll>[1]) => AskResponse<EventDocEvent[]>;
  askDocumentStateLatest: (id: string) => AskResponse<Nullable<EventDocDocumentStateAtEvent<TState>>>;
  askDocumentStateAsOfTime: (id: string, clock: QpqIsoDateTime) => AskResponse<Nullable<EventDocDocumentStateAtEvent<TState>>>;
  askPublishedVersionAsOf: (id: string, clock: QpqIsoDateTime) => AskResponse<Nullable<EventDocVersionState<TState>>>;
  // `options.validate` runs the domain rules first and throws instead of letting the fold drop a rejected event.
  askAppendServerEvent: <T>(
    modelId: string,
    type: string,
    data: T,
    version: number,
    actor: EventDocEventActor,
    options?: EventDocServerEventAppendOptions,
  ) => AskResponse<EventDocEvent>;
  askGenerateAssetUploadUrl: (docId: string, contentType: string, contentDisposition?: string) => AskResponse<EventDocAssetUploadUrl>;
  askGenerateAssetDownloadUrl: (docId: string, assetId: string, options?: EventDocAssetDownloadUrlOptions) => AskResponse<EventDocAssetDownloadUrl>;
  // Copies another collection's asset onto one of THIS collection's documents (server-side, same scope).
  askCopyAssetFrom: (
    sourceStoreName: string,
    sourceDocId: string,
    sourceAsset: EventDocAssetRef,
    targetDocId: string,
    targetFilename?: string,
  ) => AskResponse<EventDocAssetRef>;

  // Runs any story under this collection's store context.
  askProvideStore: <T>(story: AskResponse<T>) => AskResponse<T>;
};
