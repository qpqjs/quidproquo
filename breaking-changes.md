# Breaking Changes

Running log of breaking changes, grouped by target release version. Add a dot point per breaking change as it lands so the release notes can be
assembled quickly.

## vNext

- `@qpqjs/features`: the continuation service function `defineEventDocAi` declares is now named `${storeName}AiContinue`. It was `${storeName}AiChatContinue`. The shorter name leaves more room under the platform's limit on a deployed function's name (64 characters on AWS Lambda), which a long application, service or store name could go over. On the next deploy the old function is removed and the new one created; a chat turn that hands itself on while that deploy is in progress can fail once and is sent again by the user.
- `@qpqjs/features`: the content of an event doc AI chat row that is too big for the row (over 64 KB) is now saved on the chat blobs drive at `${docId}/${chatId}/row-content/${rowId}.json`. It used to be saved at `${docId}/${chatId}/${rowId}.json`. Nothing is moved and the old path is not read, so such a row in a chat made on 0.11.0 or 0.12.0 shows the notice that its content could not be loaded; the chat still opens and can be carried on. `eventDocAiChatRowContentPath` returns the new path.
- `@qpqjs/features`: a file attached to an event doc AI chat message is now one of the chat's own files, not one of the document's assets. `EventDocAiAttachment` is `{ fileId, filename, mediaType, size, pageCount? }` (`assetId` is gone), and the `ChatSend` request's `attachments` is `EventDocAiChatFileRef[]`, each `{ fileId }`. A file is added with the new `ChatFileUpload` request (`askEventDocAiChatFileUploadRequest`), which accepts PDFs, text files and images up to 30 MB, and the send refuses an id that was not uploaded into that chat. An asset id is no longer accepted, and an attachment sent before this version is not carried over: its saved file row has no `fileId` or `size`, nothing converts or skips it, and the next turn in a chat that holds one fails while listing the chat's files for the model. Start a new chat instead.
- `@qpqjs/features`: a file attached to an event doc AI chat message is no longer sent to the model. The model gets an `<attachments>` block ahead of the message's words, listing each file's id, name, type, pages and size, and none of its contents. A PDF's or text file's text is read out when the message is sent and saved beside the file as `pages.json`. Every chat's system prompt gains a paragraph on files, after the one on naming the chat, so the prompt changes once and the prompt cache is rebuilt on the first turn after upgrading.
- `@qpqjs/features`: every event doc AI chat is given five more tools, `grep`, `readPages`, `viewImage`, `viewPages` and `readWholeFile`, which read the files attached to the chat. `defineEventDocAi` declares an inline function for each (`${storeName}AiChatFileGrep`, `${storeName}AiChatFileReadPages`, `${storeName}AiChatFileViewImage`, `${storeName}AiChatFileViewPages`, `${storeName}AiChatFileReadWholeFile`). A chat with a tool of its own under one of those names now clashes, and nothing checks for it. The tools are not offered through `defineMcpEventDocAiToolset`.
- `@qpqjs/features`: `askEventDocAiSendMessage(message, attachments?)` is now `askEventDocAiSendMessage(message)`. The files it sends are the ones staged with the new `askEventDocAiStageFile`, which uploads a picked file into the chat. `EventDocAiState` gains the required `stagedFiles` (build the state with `createInitialEventDocAiState`), and `SetActiveChat` empties it when the chat changes.
- `@qpqjs/features`: `askEventDocAiAttachmentsValidate` is removed. `askEventDocAiProcessSend` takes its attachments as `EventDocAiChatFileRef[]` (it took `EventDocAiAttachment[]`), and `chatMessagesToAiMessages(messages, docStorageDrive, docId, scope?)` is now `chatMessagesToAiMessages(messages)`.
- `@qpqjs/features`: `defineEventDocAi` registers two more websocket handlers, `ChatFileUpload` and `ChatFileDownload`. An app that swaps the chat handlers for its own must cover them too.
- `@qpqjs/features`: the page's content security policy must let the browser upload to the chat blobs drive as well as fetch from it.
- `@qpqjs/web-react`: the function `useEffectCallback` and `useFastCallback` return must no longer be called while a component renders. It now switches to the newest callback when the render commits (it is built on the new `useEventHandler`), so a call made during render runs the callback from the last committed render. Calls from event handlers, effects, timers and subscriptions are unchanged. To read something during render, call the plain function instead. `useQpqAreaBinding` gains `getSnapshot` for that purpose: pass it to `useSyncExternalStore`, and keep `getCurrentState` for stories, events and effects.
- `@qpqjs/webserver`: `EmailReceiverQPQWebServerConfigSetting` gains the required `rootAddresses: string[]` and `EmailReceivingDomainQPQWebServerConfigSetting` the required `receiveAtRoot: boolean`. Only code that builds one of these settings by hand needs a change (add `rootAddresses: []` or `receiveAtRoot: false`). `defineEmailReceiver` and `defineEmailReceivingDomain` fill them in.
- `@qpqjs/cli`: a full deploy, `qpq go all all` or `qpq go:docker all all` (and `[ all ]` then `all` at the prompts), now deploys the app's domain stack and then its bootstrap stack before the services. It used to deploy the services only, and those two stacks went out only when asked for by name. A pipeline that runs `all all` will therefore apply any change waiting in `bootstrap.qpq.ts` on its next run, so check that nothing there is half finished before upgrading, and the identity it deploys as must be able to deploy those two stacks (the role `defineAwsGithubDeployRole` creates can). Naming the services or picking one stack still deploys only that. The account stack is unchanged: it is only deployed with `qpq go account`. A `go:docker` build saved by an older version cannot be deployed with `all all --from-build`; build it again.
- `@qpqjs/dev-server`: a forgot password request for a user directory the service does not define now fails. It used to answer as though an email had been sent. Only a local setup that asks for a code from a directory missing from its config is affected.

## 0.12.0

- `defineDns`: every root domain's resources are now named after the root, so the root list can be reordered and its first root removed without a resource moving to another CloudFormation logical id. The first root's resources used to be deployed under unsuffixed ids. **An app first deployed before this version must set the new `legacyUnsuffixedRootDomain` option to the root that was first in its list**, in every `defineDns` it declares (the bootstrap config and each service), before deploying this version: `defineDns(roots, { legacyUnsuffixedRootDomain: 'example.com' })`. Without it the deploy fails and rolls back, trying to create api domains, records and email identities that already exist. An app deployed for the first time on this version must not set it. The option will be removed in version 1. `domainScopedId` no longer returns the bare id for the primary root.
- `@qpqjs/deploy-aws`: the email sender construct's id no longer contains the primary root. It is `EmailSender`, or `EmailSender<root>` for an app with `legacyUnsuffixedRootDomain`, which therefore has to keep that option for as long as it declares an email sender, even after the root itself has left the list.

## 0.11.0

- `@qpqjs/features`: an event doc AI chat now names itself. `defineEventDocAi` gives every chat a `setChatName` tool (declared with its own inline function, `${storeName}AiSetChatName`) and adds a short paragraph to the end of the system prompt telling the model to name the chat on the first message and rename it when the subject clearly changes. The system prompt therefore changes once, which drops any prompt cache built on the old one, and a turn that renames the chat takes one more model step. Do not give a chat a tool of its own named `setChatName`: nothing checks for the clash yet. The tool call shows in the chat like any other.

- `@qpqjs/features`: an event doc AI chat is no longer saved as one file. Its messages are rows in a new store (`${storeName}AiChatRows`, one row per piece of a message), with the content of any row over 64 KB kept on a new drive (`${storeName}aichatblobs`), one file per row. **Every existing chat is lost**: nothing is migrated, and the chat list moves to a new store (`${storeName}AiChatList`) that starts empty. The old chat list store and chat drive (`${storeName}AiChats`) stay declared, unused and marked `deleteOnRemove`, and a later release stops declaring them, which deletes them and the old chat files. Deploy this release to every environment before that one.
- `@qpqjs/features`: the `ChatHistory` websocket request answers `{ rows, hasMore }`, one page of `EventDocAiChatRow`s (up to 50 rows and about 100 KB), and takes an optional `before` row id. It used to answer every message. `askEventDocAiChatHistoryRequest` returns that page; `askEventDocAiSelectChat` loads every page. A finished reply is no longer dispatched as `AppendChatMessage`: the new `FinalizeStream` effect turns the reply the browser streamed into a finalized message. A stream part over 100 KB is not forwarded while the reply streams; the chat is reloaded when the send ends. There is a new `ChatRowContent` request and handler (`onChatRowContent`) for the link to the content of one row held on the drive. The browser and the service must run the same version: reload open tabs after deploying.
- `@qpqjs/features`: `EventDocAiState` gains the required `chatRows` and `isHistoryStale` (build the state with `createInitialEventDocAiState`); `chatMessages` is unchanged and is always the rows grouped into messages. `AppendStreamChunk` and `ClearStream` payloads take an optional `chatId`, and a part of a reply for a chat that is not open is dropped.
- `@qpqjs/features`: `askEventDocAiChatHistoryLoad`, `askEventDocAiChatHistorySave`, `eventDocAiChatHistoryPath`, `EventDocAiChatHistoryFile`, `eventDocAiChatDriveName` and `EVENT_DOC_AI_CHAT_DRIVE_GLOBAL` are removed. Use `askEventDocAiChatMessagesLoad(docId, chatId)` and `askEventDocAiChatMessagesAppend(docId, chatId, messages)`; append takes only the new messages, not the whole chat.
- `@qpqjs/features`: the page's content security policy must let the browser fetch from the chat blobs drive, which is where row content too big for a row is downloaded from.
- `@qpqjs/webserver`: `askWebsocketSendMessage` gains the error type `TooLarge`, returned for a message over 128 KB. The dev server now refuses such a message the same way the deployed runtime always has, so a send that only worked locally now fails locally too. A websocket send that fails for a reason other than a closed connection is now logged as a warning where it used to be dropped silently.
- `@qpqjs/features`: `askServiceRequest` takes an optional fourth argument, `{ timeoutMs }`, and fails with its new `Timeout` error type when no response arrives in time. The event doc AI chat's list, create, history and row content requests use 30 seconds; a send has no limit.

- `defineStorageDrive` and `defineKeyValueStore`: a drive or store that leaves the config is now **deleted with everything in it** unless something says to keep it. It used to be kept. The new `deleteOnRemove` option decides for one drive or store; without it the deployment's `defineAwsDataStoreRemovalPolicy` decides; with neither it is deleted. Removing, renaming or replacing one, or tearing down its service, all count. Before deploying this version, set `deleteOnRemove: false` on every drive and store whose data must be kept, or declare `defineAwsDataStoreRemovalPolicy(AwsDataStoreRemovalPolicy.retain)` in the service. The first deploy changes every unmarked bucket and table to delete on removal, adds the function that empties each bucket, and turns each table's deletion protection off. User directories, keys, secrets and graph databases still default to kept.
- `@qpqjs/features`: an event doc collection's lists store (`${storeName}Lists`), snapshots store (`${storeName}Snap`) and legacy summary store (the bare `${storeName}`) are now deleted with their rows when they leave the config, through `defineKeyValueStore`'s new `deleteOnRemove` option. They hold only what the events can rebuild. The first deploy switches the three tables to delete on removal and turns their deletion protection off. Renaming a collection's store name, or tearing down its service, deletes them; reproject afterwards. The legacy summary store is still what a rebuild from the old summary tables reads, so run that rebuild before anything removes it. The events store and the blob drive take the collection's new `deleteOnRemove` option (`defineEventDoc`, `defineTenantedEventDoc` and `defineEventDocSummary` all accept it); without it they follow the rule above: declare a retain policy, or they too are deleted on removal.

## 0.10.0

- `defineQueue`: `maxTries` now defaults to 5 (was 1). A try is used up when a handler fails and also when the provider receives a message but cannot run the consumer (one capped with `maxConcurrentExecutions` that is already busy), so with a single try a message could go to the dead letter queue without its handler ever running. A handler on a queue that does not set `maxTries` may now run up to 5 times for one message, `ttRetryInSeconds` apart, so it must be safe to repeat; pass `maxTries: 1` to keep the old behaviour. The framework's own migrations, seeds and event doc AI chat queues keep a single try.
- `@qpqjs/features`: `askEventDocAiAuthorise(action, docId)` takes the document the chat is opened on as a required second argument, and a collection's `authorise` inline function now receives it as `docId` for a websocket chat (`EventDocAuthoriseInput.docId`). `askEventDocAuthorise` gains an optional fourth argument for it.

## 0.9.1

## 0.9.0

- `@qpqjs/features`: `EventDocListConfig` gains a required field, `listView` (the list view a list reads, `''` for the summary). A host that builds the config sets it. `EventDocListState.items` is now `EventDocListRow[]`, a row of whichever view the list reads: a summary list's rows are still summaries, and a host that needs them typed casts or checks `listView`.
- `@qpqjs/features`: `askEventDocReprojectHead(modelId)` on a document with no events now removes its list view rows, where it did nothing. It also takes an optional second argument, the registered functions name to project with.
- `@qpqjs/features`: `defineEventDocSummary` now also declares a reproject queue per store (`${storeName}Reproj`), so each event doc collection deploys one more queue. With an `owner`, the queue is declared for the owner's module only, which needs the config to name its module first (`defineModule`, usually through `defineApplicationModule`).
- `@qpqjs/features`: an event doc collection's summaries now live in a new lists store (`${storeName}Lists`, pk `viewName#type`, sk `id`, the summary nested under `state`), written and read by the same code as every other list view. `defineEventDocSummary` declares it beside the events and snapshots stores. The store under the bare name stays declared and is no longer read or written, so after deploying, every existing document is missing from lists and lookups by id or code until it is reprojected (`askEventDocReprojectHead`). Do not create by code (`askEventDocGetByCodeOrCreate`) until that has run, or it creates a second document with the same code.
- `@qpqjs/features`: `askEventDocSummaryViewWrite(modelId, view)` is removed. Use `askEventDocListViewWrite(modelId, EVENT_DOC_SUMMARY_VIEW, eventId, view, options?)`.
- `@qpqjs/features`: `askEventDocDelete(id)` is removed. Use `askEventDocListViewsDelete(id)`, which deletes the summary row and every declared list view's row.
- `@qpqjs/features`: `askEventDocSummaryRefold` is removed. The summary is refolded by the same call as every list view: `askEventDocListViewRefold(modelId, EVENT_DOC_SUMMARY_VIEW, appendedEvents, trusted)`. `askEventDocAppendRefold(modelId, events)` takes a third argument, `trusted` (whether the events passed the append gate).
- `@qpqjs/features`: the summary is now an ordinary view, declared for every doc type at every version, so `EventDocSummaryView` (and `EventDocSummary`) gain the base fields every view carries: `schemaVersion`, `documentVersion`, `status`, and the optional `deletedBy` and `recentClientMessageIds`. Nothing is removed. A hand-built summary must set them (spread `createEventDocSummarySeed()`), and an unfolded summary now has an empty `id`, `code` and `name` where it had `NO_INIT`.
- `@qpqjs/features`: `applyEventDocSummaryEvent` is removed, along with the summary state updaters `setSummaryCode`, `setSummaryName`, `deleteSummary` and `restoreSummary` (the base reducer every view shares folds those events). Fold a summary with `foldEventDocSummary(events)`, or through a definition's `views.summary.fold` or `foldListView`.
- `@qpqjs/features`: `foldEventDocSummary(events)` now skips the events a view can reject on its own (a repeated `clientMessageId`, an event below the document's schema version, an edit to a published or deleted document), where it applied every event it was given.
- `@qpqjs/features`: a snapshot written before this release holds a summary with no `schemaVersion` and is no longer used as a seed, so each document is folded from the start of its log the first time it is projected.
- `@qpqjs/features`: every append now brings the summary row up to date before it returns, not only an append of a lifecycle event, so each append adds one read and one write of the lists store.
- `@qpqjs/features`: `EventDocStore` gains a required `listsStoreName`. Build stores with `buildEventDocStore`, which derives it.
- `@qpqjs/features`: a doc type or view name holding `#` now throws when its definition is created.

## 0.8.0

- `@qpqjs/deploy-aws`: a storage drive lifecycle rule with `deleteAfterDays` now also removes the old versions a delete, an overwrite or the expiry leaves hidden in the versioned bucket, 7 days after they are hidden, so the delete is permanent as documented. Drive buckets used to keep every hidden version forever, still billed. The first deploy permanently removes hidden versions older than 7 days in those drives, including the admin logs under `defineAdminSettings({ logRetentionDays })`.

## 0.7.0

- `@qpqjs/features`: with `sendUsageToFrontend: true`, `defineEventDocAi` no longer sends token usage on the live stream's finish parts. Read it from the finalized message or the chat history instead.

## 0.6.3

## 0.6.2

## 0.6.1

## 0.6.0

- `@qpqjs/features`: `defineAdminSettings` no longer declares the `admin-notifier` bus, its `defineNotifyError` or the `admin-alarms` queue by default, so the default alarms and the admin alarm view are gone. Pass `disableAlarms: false` in the advanced settings to keep them.

## 0.5.0

- `@qpqjs/config-aws`: `awsNamingUtils.getAppStackName(application, environment, feature, suffix)` is now `getAppStackName(application, environment, suffix, feature?)`, with the optional feature last like the other name builders.
- `@qpqjs/deploy-aws`: `qpqDeployAwsUtils.getForeignConfigs(configs, qpqConfig)` is removed. Use `qpqCoreUtils.getForeignItems(settings, qpqConfig)` from `@qpqjs/core`, the inverse of `getOwnedItems`, which now lives beside it.
- `@qpqjs/tsconfig`: `tsconfig.commonjs.json` and `tsconfig.esm.json` now set `include` (`src`), `exclude` (tests, `__fixtures__`, `testing` folders) and `outDir` (`lib/commonjs`, `lib/esm`) relative to the extending package. A config that extended one of them without its own `include` compiled everything under its folder and now compiles `src` only; a config with its own `exclude` keeps it, since `exclude` replaces the inherited list.
- `@qpqjs/features`: `askMcpEventDocAiAuthorise(store, event, action)` is removed. Call `askEventDocAuthorise(store, action, event)` from `@qpqjs/features` instead; it is the one story that runs a collection's `authorise` hook for routes, MCP calls and websocket chats.

## 0.4.0

- `askRandomNumber` is `askMathRandomNumber` (A3, noun first); every framework call site, the docs and the scaffold follow.
- `askDelay` is `askPlatformDelay` (A3, noun first); every framework call site, the docs and the scaffold follow.
- `askNewSortableGuids` is `askGuidNewSortableMany` (A3, noun first); every framework call site, the docs and the scaffold follow.
- `askNewSortableGuid` is `askGuidNewSortable` (A3, noun first); every framework call site, the docs and the scaffold follow.
- `askNewGuid` is `askGuidNew` (A3, noun first); every framework call site, the docs and the scaffold follow.
- `actionResultErrorFromCaughtError` no longer classifies throttles and transient failures on its own: an unmapped name is a GenericError. The classification is the error-map entry `transientErrorMap(errorType?)` (core, `logic/actionResult/`, with `TRANSIENT_ERROR_NAMES` and `isTransientErrorName` moved beside it from `logic/transientErrorNames`), which every AWS processor now spreads ahead of its own map, so AWS behaviour is unchanged; a custom processor that relied on the hidden fallback spreads it too (B3).
- `@qpqjs/actionprocessor-aws` event processors no longer read `process.env` at module load (B10): `getS3FileEventEventProcessor(storageDriveName, storageDriveRuntime)`, `getDynamoKvsStreamEventProcessor(kvsStreamLambdaSettings)` and `getApiGatewayWebsocketEventEventProcessor(websocketApiName)` take what their lambda handler reads through `getLambdaEnvironment()`, which now also carries `storageDriveName`, `storageDriveRuntime`, `keyValueStoreName`, `kvsStream` and `websocketApiName`; the `GLOBAL_*` constants are gone.
- `askEventGetStorySession` resolves `Nullable<StorySession>`: an event source with no session of its own (the js noop, an unscoped S3 object, an SQS record without one, an http route whose session story yields none) answers `null`, never `undefined`; `askProcessEvent` treats null as 'start a fresh session' (G5).
- `EventBusActionType.SendMessages` and `QueueActionType.SendMessages` are `EventBusActionType.SendMessage` / `QueueActionType.SendMessage`, matching the last segment of their unchanged action ids (A2). The requesters keep their names (`askEventBusSendMessages`, `askQueueSendMessages`).
- `@qpqjs/web-admin` and `@qpqjs/web-react` creators drop the `UI` infix (E3): `askAuthUISet*` is `askAuthSet*`, `askUISessionLog*` is `askSessionLog*`, `askUIVolatile*` is `askVolatile*`, `askUIShowError` / `askUIStartLoading` / `askUIStopLoading` are `askSystemShowError` / `askSystemStartLoading` / `askSystemStopLoading`, and `askSharedQueryParamsUISetParam` is `askSharedQueryParamsSetParam`.
- `@qpqjs/features` creators drop their `UI` / `Chrome` infixes (E3): every `askUI<Module><Verb>` is `ask<Module><Verb>` (list, export and import UIs, tenant membership, event-doc AI, workspace), `askChrome<Verb>` is `askEventDocWorkspaceChrome<Verb>`, and the list logic story that collided is `askEventDocListChangePageSize` (the creator keeps `askEventDocListSetPageSize`).
- `@qpqjs/web-react` shared query params: `sharedQueryParamsLogic` is `frontendSharedQueryParamsApi` and `sharedQueryParamsInitialState` is `createInitialSharedQueryParamsState()`; the module is laid out as `types/`, `effects/` (`SharedQueryParamsSetParamPayload` named), `actionCreators/`, `stateUpdaters/` and `logic/` (E1).
- `@qpqjs/web-admin` admin app session effects follow the module layout: `AdminSessionEventType` is `AdminSessionEffect` (PascalCase members, same stored values), `AdminSessionEvents` is `AdminSessionEffects`, and each `<Verb>Event` / `<Verb>Data` pair is `AdminSession<Verb>Effect` / `AdminSession<Verb>Data` (`SessionStarted`/`SessionEnded` collapse to `AdminSessionStarted…`/`AdminSessionEnded…`); the state types live in `types/` and the `createInitial*State` factories in `logic/` (E1).
- Tenant fold effects follow the module layout: `TenantEffect.setBrand` is `TenantEffect.SetBrand` (same `SET_BRAND` value on the wire), `SetBrandEffect` is `TenantSetBrandEffect`, and `TenantEffects`, the enum and the effect live under `tenant/fold/effects/`; `createInitialTenantDocumentState` and `foldTenantDocument` under `tenant/fold/logic/` (E1/E2).
- `defineDomainProxy` no longer takes `domainProxyViewerProtocolPolicy` and the webserver `DomainProxyViewerProtocolPolicy` enum is gone; on AWS declare `defineAwsDomainProxyViewerProtocolPolicy(domainProxyName, AwsDomainProxyViewerProtocolPolicy.httpsOnly | redirectToHttps | allowAll)` from `@qpqjs/config-aws` (default redirect-to-https, as before) (D3).
- `defineQueue` no longer caps `ttRetryInSeconds` at 15 minutes; the deployed consumer's timeout is capped at lambda's ceiling and the queue's visibility timeout honours the full delay. `defineUserScriptRunner` only checks for whole positive numbers; lambda's timeout and memory ceilings are checked at synth (`assertLambdaTimeoutInSeconds`, `assertLambdaMemoryInMiB` in `@qpqjs/config-aws`) (D3).
- `FileUploadSettings.maxFileSizeBytes` is optional and `defaultFileUploadSettings` no longer carries the 10MB API Gateway cap; the AWS runtime resolves it with `getAwsFileUploadSettings` (D3).
- `cloudflareApiKeySecretName` is gone from `defineApi`, `defineWebEntry`, `defineWebsocket` and `defineSubdomainRedirect` options and settings, with the webserver `services/cloudflare` service (never wired: its entry was commented out) and the `CloudflareDnsDeployEvent` types; Cloudflare DNS was a platform concern on neutral settings (D3). Drop the option; nothing read it.
- `awsNamingUtils` moved from `@qpqjs/actionprocessor-aws` to `@qpqjs/config-aws` (same namespace, same functions), with `getScopedKvsIndexAttributeName` beside it; `@qpqjs/actionprocessor-aws` no longer exports either (D6).
- Singleton settings get the two-form accessors `get<X>Config(cfg)` (null when absent) and `resolve<X>ConfigOrThrow(cfg)` in their own folders (D5): webserver `getDnsConfig` / `resolveDnsConfigOrThrow` (with `getRootDomains` and `getPrimaryRootDomain`, moved out of `configUtils/dns`), `getEmailSenderConfig` / `resolveEmailSenderConfigOrThrow` (replacing the array-returning `getEmailSenderSettings`; a second `defineEmailSender` in one service now throws), core `getJavascriptRuntimeConfig` (unchanged, always resolves to the defaults) and `getUserScriptRunnerConfig` / `resolveUserScriptRunnerConfigOrThrow` (replacing `getUserScriptRunner`).
- `qpqWebServerUtils.getEmailReceiverConfigs` is `getAllEmailReceiverConfigs`, joined by `getOwnedEmailReceiverConfigs`, `getEmailReceiverByName(name, cfg)` and `resolveEmailReceiverOrThrow`; `getEmailReceiversForStorageDrive` takes `(storageDriveName, cfg)`. The setting lives in `config/settings/emailReceiver/` (D5).
- `qpqWebServerUtils.getApiConfigs` is `getAllApiConfigs`, joined by `getOwnedApiConfigs`, `getApiByName(apiName, cfg)` and `resolveApiOrThrow`; the api setting lives in `config/settings/api/` (D5).
- `qpqWebServerUtils` websocket accessors follow D5: `getAllWebsocketConfigs(cfg)`, `getOwnedWebsocketConfigs(cfg)`, `getWebsocketByName(apiName, cfg)` (null when missing) and `resolveWebsocketOrThrow(apiName, cfg)` replace `getWebsocketSettings`, `getOwnedWebsocketSettings` and the throwing `getWebsocketEntryByApiName`; the setting lives in `config/settings/websocket/`.
- `qpqWebServerUtils` cache accessors follow D5: `getAllCacheConfigs(cfg)`, `getOwnedCacheConfigs(cfg)` (was `getAllOwnedCacheConfigs`), `getCacheByName(name, cfg)` (null when missing) and `resolveCacheOrThrow(name, cfg)` (was the throwing `getCacheConfigByName`); the setting lives in `config/settings/cache/`.
- `qpqCoreUtils.getUserDirectories` and `getOwnedUserDirectories` are `getAllUserDirectoryConfigs` and `getOwnedUserDirectoryConfigs`; the user directory setting, its MFA enums and types live in `config/settings/userDirectory/` (D5).
- `qpqCoreUtils.getOwnedSigningKeys` is `getOwnedSigningKeyConfigs`; the signing key setting and accessors live in `config/settings/signingKey/` (D5).
- `qpqCoreUtils.getOwnedCryptoKeys` is `getOwnedCryptoKeyConfigs`; the crypto key setting and accessors live in `config/settings/cryptoKey/` (D5).
- `qpqCoreUtils.getEventBusConfigByName` is `getEventBusByName(name, cfg)` (null when missing, same published-name-first lookup) with a new `resolveEventBusOrThrow`; the event bus setting lives in `config/settings/eventBus/` (D5).
- `qpqCoreUtils` storage drive accessors follow D5: `getAllStorageDriveConfigs(cfg)`, `getOwnedStorageDriveConfigs(cfg)`, `getStorageDriveByName(name, cfg)` (null when missing) and new `resolveStorageDriveOrThrow(name, cfg)` replace `getStorageDrives`, `getOwnedStorageDrives` and the undefined-returning finder; `getStorageDriveNames` stays. The setting and its `StorageDrive*` types live in `config/settings/storageDrive/`.
- `qpqCoreUtils` key value store accessors follow D5: `getAllKeyValueStoreConfigs(cfg)`, `getOwnedKeyValueStoreConfigs(cfg)`, `getKeyValueStoreByName(name, cfg)` (name first, null when missing) and new `resolveKeyValueStoreOrThrow(name, cfg)` replace `getAllKeyValueStores`, `getOwnedKeyValueStores` and `getKeyValueStoreByName(cfg, name)`; the setting and its `Kvs*` types live in `config/settings/keyValueStore/`.
- `qpqCoreUtils.getOwnedSecrets` is `getOwnedSecretConfigs`; the secret accessors live in `config/settings/secret/logic` (D5).
- `qpqCoreUtils` queue accessors follow D5: `getAllQueueConfigs(cfg)`, `getOwnedQueueConfigs(cfg)`, `getQueueByName(name, cfg)` (returns null, name first) and `resolveQueueOrThrow(name, cfg)` replace `getQueues`, `getOwnedQueues` and `getQueueByName(cfg, name)`; the setting lives in `config/settings/queue/` with its types. `@qpqjs/actionprocessor-aws` `getQueueConfigSetting` is deleted in favour of `resolveQueueOrThrow`.
- `@qpqjs/features` admin log search takes one object: `askLogGetAll(query: LogDeepSearchQuery)` and `askLogMetadataList(query: LogSearchQuery)` replace the ten and nine positional parameters; `GetLogsParams` is gone, the route body is a `LogDeepSearchQuery` (G3).
- `qpqWebServerUtils.fromJsonEventRequest` (the throwing twin) is deleted; use `askFromJsonEventRequest`, which answers `BadRequest` through the story. `uniqueBy` moved from `@qpqjs/web` to `@qpqjs/core` (web still re-exports it) and gained a `unique` sibling for plain values; `getMillisecondsBetween(startIso, endIso)` is the one duration helper (C5).
- `@qpqjs/features` admin login routes now run the `@qpqjs/webserver` auth controller against the admin user pool (`defineGlobal(AUTH_USER_DIRECTORY_GLOBAL_KEY, 'qpq-admin')`), so the `/challenge` route also accepts the MFA challenges; `defineAdminServiceAuthRoute`, the admin `loginController` and the admin copies of `askAuthLogin`, `askAuthRefreshToken` and `askAuthRespondToChallenge` are deleted (C5).
- `@qpqjs/webserver` seed and migration deploy logic stories are `askSeedProcessDeploy` and `askMigrationProcessDeploy` (were both `onDeploy` in `onDeployLogic`; the `onDeploy` entry handlers keep their names) (C1).
- `@qpqjs/features` websocket queue stories are noun first (C1): the connection data stories are `askConnection<Verb>` (`askConnectionGetById`, `askConnectionUpsert`...), the message and lifecycle processors `askWebSocketQueueProcess<Trigger>` (`askWebSocketQueueProcessMessage`, `...ProcessConnect`...), and `askSendMessage`, `askBroadcastUnknownMessage`, `askSendToConnectionCleaningUpStale`, `askSendAnyWebSocketQueueEventMessageWithCorrelationToFrontend`, `askStateDispatchToFrontend` and `askTryAuthenticateConnection` are `askWebSocketQueueSendMessage`, `askWebSocketQueueBroadcastUnknownMessage`, `askWebSocketQueueSendToConnectionCleaningUpStale`, `askWebSocketQueueSendEventMessageWithCorrelationToFrontend`, `askWebSocketQueueStateDispatchToFrontend` and `askConnectionTryAuthenticate`; files renamed with them.
- `@qpqjs/features` admin stories are noun first (C1): the log, log metadata, log log, redacted log, entity row, action row, entity lookup, notify-error, maintenance, action search and admin websocket stories carry their domain first (`askGetLogs` is `askLogGetAll`, `askSendLogToAdmins` is `askLogSendToAdmins`, each data module's `askUpsert` is `ask<Entity>Upsert`, and so on through 36 names); files renamed with them.
- `@qpqjs/webserver` auth and migration stories are noun first (C1): `askLogin`, `askSignOut`, `askRefreshToken`, `askForgotPassword`, `askConfirmForgotPassword`, `askChangePassword`, `askAssociateSoftwareToken`, `askRevokeSession`, `askRespondToAuthChallenge` and `askGetAuthUserDirectoryName` are `askAuthLogin`, `askAuthSignOut`, `askAuthRefreshToken`, `askAuthForgotPassword`, `askAuthConfirmForgotPassword`, `askAuthChangePassword`, `askAuthAssociateSoftwareToken`, `askAuthRevokeSession`, `askAuthRespondToChallenge` and `askAuthGetUserDirectoryName`; `askRunPendingMigrations`, `askPendingMigrations`, `askIsMigrationPending`, `askRecordMigrationRan` and `askGetMigrationBySrcPath` are `askMigrationRunPending`, `askMigrationListPending`, `askMigrationIsPending`, `askMigrationRecordRan` and `askMigrationGetBySrcPath`.
- Composers are singular (B2): `getUserScriptBuildActionProcessors` in `@qpqjs/user-script` is `getUserScriptBuilderActionProcessor` (its file moved with it, which is the runtime pointer `defineUserScriptBuilder` sets), and `getUserScriptRunnerActionProcessors` in `@qpqjs/actionprocessor-node` is `getUserScriptRunnerActionProcessor`.
- `qpqCoreUtils` config lookups follow B4: `getSecretByName`, `getCryptoKeyByName`, `getSigningKeyByName`, `getUserDirectoryByName` and the new `getParameterByName` return `null` when the setting is missing; the throwing forms are `resolveSecretOrThrow`, `resolveCryptoKeyOrThrow`, `resolveSigningKeyOrThrow`, `resolveUserDirectoryOrThrow` and `resolveParameterOrThrow` (was `getParameterConfig`).
- Error catalog entries are renamed to the standard names (A5): `Throttling` (config, crypto) and `ServiceUnavailable` (key value store, event bus, queue) are `Throttled`; `TimedOut` (user script) is `Timeout`; and `ErrorTypeEnum.TimeOut` is `ErrorTypeEnum.Timeout` (value `'Timeout'`). Code matching on `askX.errorType.Throttling`, `.ServiceUnavailable`, `.TimedOut` or `ErrorTypeEnum.TimeOut` changes to the new member.
- `DynamicFunctionsExecuteErrorTypeEnum` is gone (A5): the four entries live on `askDynamicFunctionExecute.errorType` (`DynamicFunctionsNotFound`, `ModuleLoadFailed`, `FunctionNotFound`, `FunctionThrew`) and the values are now action-scoped strings.
- `askGraphDatabaseExecuteOpenCypherQuery` carries an error catalog (A5): a missing database definition, a missing read or write endpoint and a query the database rejects answer `GraphDatabaseNotFound`, `EndpointNotFound` and `QueryFailed` on its `errorType` instead of `GenericError`.
- `askStreamRead` carries an error catalog (A5): reading an unknown or closed stream answers `askStreamRead.errorType.StreamNotFound` and a producer failure `askStreamRead.errorType.StreamFailed` (both were a thrown `GenericError` before).
- `askExecuteStory` (NotFound: the runtime could not be loaded) and `askTraceStory` (BadRequest, NotFound) now carry error catalogs (A5); their processors return the action-scoped values instead of the bare `ErrorTypeEnum` ones.
- `askAiPrompt` and `askAiPromptStream` now carry error catalogs (A5): a missing ai config, an unsupported model and a reply that fails `outputSchema` come back as `askAiPrompt.errorType.NotFound` / `.NotImplemented` / `.Invalid` (action-scoped strings) instead of the bare `ErrorTypeEnum` values. Unexpected provider failures are still `GenericError`.
- `ContextReadAction`, `StateReadAction` and `StateDispatchAction` are gone from `@qpqjs/core` (A7): type a mock or override with `ActionOf<typeof askContextReadBase>` / `ActionOf<typeof askStateReadBase>` / `ActionOf<typeof askStateDispatchBase>` (the payload types `ContextReadActionPayload`, `StateReadActionPayload`, `StateDispatchActionPayload` remain). `ExtractGeneratorReturnType` is folded into `AskResponseReturnType`. `QpqLogList` is gone from `@qpqjs/webserver`; it was `QpqPagedData<StoryResultMetadata>` from core.
- `@qpqjs/features` event doc store context (A8): `askEventDocResolveStore` is `askEventDocStoreReadOrThrow`, and `askEventDocProvideStore(options, story)` is gone; write `askEventDocStoreProvide(buildEventDocStore(options), story)`. The store context is local (never serialized), so its new key `qpq-event-doc-store` changes nothing on the wire.
- `@qpqjs/features` event doc AI context (A8): `askEventDocAiContextRead` is `askEventDocAiRead` and `askEventDocAiContextProvide` is `askEventDocAiProvide`, now under `eventDocAi/context`; the serialized key is `qpq-event-doc-ai` (was `event-doc-ai-context`), so deploy all services of an app together.
- `@qpqjs/features` websocket queue context (A8): `askWebsocketReadConnectionInfo` is `askWebsocketConnectionInfoRead`, `askWebsocketProvideConnectionInfo` is `askWebsocketConnectionInfoProvide`, `askWebsocketReadApiNameOrThrow` is `askWebsocketApiNameReadOrThrow`; the context's serialized key is `qpq-websocket-connection-info` (was `websocket-connection-info`), so deploy all services of an app together.
- The test helpers (`runStory`, `captureRequester`, `buildTestQpqConfig`, `throwsError`, `expectError`, `StoryError`, `buildTestStorySession`, `createStubLogger`, `buildActionProcessorList`, `buildActionProcessorResolver`, `TEST_TIME_NOW` and friends) moved from `@qpqjs/core` to `@qpqjs/testing` (T2). Add `@qpqjs/testing` to devDependencies and change the import; nothing else about them changed. `@qpqjs/dev-server` no longer exports `runKvsRepositoryContractTests`.
- Every `@qpqjs/*` package (and `quidproquo`, `create-qpq-app`) now publishes an `exports` map. Resolvers that honour it (Node, TypeScript under `node16`/`bundler` resolution) can no longer deep-import `@qpqjs/<pkg>/lib/...`; use the package root or a published subpath (`@qpqjs/dev-server/config`, `@qpqjs/testing/vitest`, `@qpqjs/actionprocessor-node/traceStoryExecution`, `@qpqjs/eslint-config/plugin`). All packages declare `engines.node >= 24`.
- Exported `interface`s across `@qpqjs/core`, `webserver`, `features`, `config-aws`, `deploy-aws`, `actionprocessor-aws`, `dev-server`, `web-admin` and `cli` are now `type` aliases (G5). Code that extended them with `interface X extends Y` still works through intersection; declaration merging into them no longer does.
- `adminUserDirectoryResourceName` (`@qpqjs/features`) is renamed `ADMIN_USER_DIRECTORY_NAME` and lives in the admin constants; the value (`qpq-admin`) is unchanged.
- `InvalidBatchSizeError` / `InvalidBatchSizeErrorCode` (askMapParallelBatch) and `InvalidKvsPartialPropertyError` / `InvalidKvsPartialPropertyErrorCode` (askKeyValueStoreUpdatePartialProperties) are removed from `@qpqjs/core`; both stories now throw a qpq `Invalid` error through `askThrowError` with the same message.
- `askTenantApiRequest`, `askEventDocAiServiceRequest` (`@qpqjs/features`) and `askSessionApiRequest`, `askSessionApiRequestOrThrow`, `askPlatformRequest` (`@qpqjs/web-admin`) now take `<TResult, TPayload = unknown>`; callers passing two type arguments must swap them.
- Generic order is now `<TResult, TPayload>` on `askNetworkRequest`, `askApiRequest` (both were `<TPayload, TResult>`) and `askServiceRequest` (was `<TPayload, TResponse>`); `askInlineFunctionExecute` and `askServiceFunctionExecute` keep result-first and gain a `TPayload = unknown` default. Callers that pass two type arguments to the first three must swap them; callers can now pass only the result type.
- `askLogTemplateLiteral` is removed from `@qpqjs/core`; `askLog` is the requester itself (same action type, same payload `LogTemplateLiteralActionPayload`). Processors that referenced `askLogTemplateLiteral` use `askLog`. `GenericDataResourceActionTypeEnum` in `@qpqjs/webserver` no longer has a default export; use the named import.
- Typo renames: `defineAwsDyanmoOverrideForKvs` / `QPQAwsConfigSettingType.awsDyanmoOverrideForKvs` (value `@quidproquo-aws/config/awsDynamoOverrideForKvs`) are now `defineAwsDynamoOverrideForKvs` / `awsDynamoOverrideForKvs`; `getDynamoTableNameOverrride` is `getDynamoTableNameOverride` (`@qpqjs/config-aws`); `getVirualNetworkConfigs` is `getVirtualNetworkConfigs` and `defineGraphDatabase`'s `virualNetworkName` is `virtualNetworkName` (`@qpqjs/core`); `getAllOwnedCertifcateConfigs` is `getAllOwnedCertificateConfigs` (`@qpqjs/webserver`).
- `preformNetworkRequest` in `@qpqjs/webserver` is renamed `performNetworkRequest` (file `utils/performNetworkRequest.ts`). Update imports.
- A setting under an application with no `environment` now counts as `production` when `flattenQpqConfig` resolves environment-scoped settings (it used to assume `development`), matching `getApplicationModuleEnvironment`. Set `environment` on the application if you relied on the old default.
- `defineStateMachine` from `@qpqjs/xstate` now returns a `QPQConfig` instead of `QPQConfigSetting[]`. Code typing the result as `QPQConfigSetting[]` should use `QPQConfig`.
- `@qpqjs/dev-server` no longer exports `eventBusPlugin` or `eventBusImplementation`: the plugin was a no-op and is deleted, nothing replaces it (G11).
- Dead exports removed from `@qpqjs/core` and `@qpqjs/webserver` (G11): `qpqCoreUtils.getApplicationConfigRoot`, `getQueueConfigSettingByName`, `getOwnedDynamicFunctions`, the test helpers `expectSuccess` and `mockActions` (use `runStory` and `expectError` from `@qpqjs/testing`), the `qpqStory` and `ActionProcessorReturnType` types, and the webserver action and payload types `ApiRequestAction`, `DnsResolveHostsAction`, `OpenApiGetDocumentActionPayload` and `RouteAuthValidationResolveContextActionPayload`.
- `@qpqjs/webserver` drops `getAllRoutesForApi`, and `askAllMigrations` and `getAllWebsocketSrcEntries` are no longer exported (private to the files that use them) (G11).
- `@qpqjs/features` no longer exports `TENANT_SCOPE_PREFIX`, `PERSONAL_SCOPE_PREFIX` or `eventDocSummarySchema` (G11): build and read scopes with `composeTenantScope`, `composePersonalScope` and `parseStorageScope`, and validate summaries with `eventDocSummaryViewSchema`.
- `@qpqjs/deploy-aws` drops `getLambdaLayersWithFullPaths` (G11).
- `@qpqjs/config-aws` renames the misspelt types `AwsDyanmoOverrideForKvsQPQConfigSetting` and `QPQConfigAdvancedAwsDyanmoOverrideForKvsSettings` to `AwsDynamoOverrideForKvsQPQConfigSetting` and `QPQConfigAdvancedAwsDynamoOverrideForKvsSettings` (G1).
- `@qpqjs/deploy-aws` `Function` construct: `FunctionProps` takes one `handler` (the exported handler name, which is also its build folder) in place of `functionType` plus `executorName` (D8). The `apiLayerVersions`, `vpc` and `securityGroups` props are gone from `Function`, and `apiLayerVersions` from every feature construct; pass `virtualNetworkName` and the construct resolves the VPC and workload security group through `lookupVirtualNetwork` (D8).
- `awsLambdaUtils.randomGuid` is gone from `@qpqjs/actionprocessor-aws`; use `generateUuid` from `@qpqjs/core` (B7).
- `@qpqjs/eslint-config` no longer exports `qpqPlugin` by name from its root; import the plugin's default export from `@qpqjs/eslint-config/plugin` (H1).
- `getLambdaRuntimeRemainingTimeActionProcessor(context)` in `@qpqjs/actionprocessor-aws` and `getServiceRequestActionProcessor(sendEventRef)` in `@qpqjs/web-react` return an `ActionProcessorListResolver` built by `createActionProcessor` instead of a processor list (A7). Register the result alongside the other resolvers; spreading it into a processor map adds nothing.
- Unknown queues and event buses answer `QueueNotFound` (`askQueueSendMessages`) and `TopicNotFound` (`askEventBusSendMessages`) instead of `NotFound`, on the dev server and on AWS; a caller matching on `NotFound` must match the new names (B3).
- `@qpqjs/deploy-aws` secret and parameter constructs (D8): `QpqCoreSecretConstruct.secret` and `QpqCoreParameterConstruct.stringParameter` are both `resource`; `QpqCoreSecretConstructBase` and `QpqCoreParameterConstructBase` are replaced by `QpqReadWriteResourceConstructBase` (imported from `constructs/base/QpqReadWriteResourceConstructBase`, it is not in the base barrel); `grantRead` and `grantWrite` return `void` rather than the `aws_iam.Grant`.

## 0.3.0

- `@qpqjs/features` moves from zod 3 to zod 4 (`^4.6.7`) and drops `zod-validation-error`. Every schema a service hands the framework (a dynamic route's `body` / `query` / `response`, `askValidateModelOrThrowError`, `tenantMemberRolesSetRequestSchema` consumers) must come from zod 4: import `z` from `'zod'` (the `'zod/v4'` subpath still works but is no longer needed), and replace the three-argument `z.ZodType<Out, z.ZodTypeDef, In>` with `z.ZodType<Out, In>`. Validation failures from `askValidateModelOrThrowError` are now worded by `z.prettifyError` (one block per issue: a `✖` line with the message, then `  → at <path>` on the next line) instead of zod-validation-error's single sentence; code that matched on that text needs updating. `@qpqjs/actionprocessor-aws` also declares zod 4 so the Vercel AI SDK resolves to the same copy.
- A `defineGraphDatabase` Neptune cluster now deploys with IAM database authentication on, and the framework signs every openCypher request (SigV4, service `neptune-db`) with the service role, which is granted `neptune-db:ReadDataViaQuery`, `WriteDataViaQuery` and `DeleteDataViaQuery` on that cluster alone. Anything else that reached the cluster over the VPC with an unsigned request (a hand-rolled client, a notebook) is refused after the next deploy of the api stack; give it its own IAM grant and sign its requests.
- `defineEventDocTransfer` gains an `authorise` option (the collections' authoriser inline function name), and `defineTenantedEventDocTransfer` sets it to the tenant authoriser by default. Inside a tenant a transfer now requires `eventDoc:<store>:read` on every collection it manifests, exports or plans, `create` or `write` on each one it imports into, and `delete` to force an overwrite; a member whose roles lack them gets Forbidden where membership alone used to pass. Pass `authorise: ''` on a tenanted transfer to keep the old scope-only gating. Imports also run the collection's registered validator and fold over the bundle's tail (after INIT_STATE), so a bundle carrying an event the validator rejects or the fold cannot read is refused with Invalid instead of landing in the log.
- `EventDocAuthoriseInput.event` is now optional: a websocket chat has no HTTP request, and `defineEventDocAi` chat methods now run the collection's `authorise` hook for `read` before every chat method. An authoriser that read `input.event` must handle it being absent (decide from the scope, store and action, as the tenant authoriser does). To gate chats, pass the collection's authoriser name as the new `authorise` option of `defineEventDocAi` (the same name its `defineEventDocRoutes` declares); without it chats stay gated by scope alone.
- Http route params are now percent-decoded before they reach the handler, on Lambda, the dev server and CloudFront seo routes: a request to `/log/svc%3A%3A1` gives `params.correlationId === 'svc::1'`. Matching still runs on the encoded path, so an encoded slash never changes the route, and a param that is not valid percent-encoding is a 404. Remove any `decodeURIComponent(params.x)` in a controller (it would now double-decode) and any client that left characters unencoded so the server would see them literally; `encodeURIComponent` the whole segment instead. Queue message type matching (`awsLambdaUtils.matchUrl`) is unchanged; http routes use the new `awsLambdaUtils.matchRoutePath`.

## 0.2.1

## 0.2.0

- Every package except `quidproquo` and `create-qpq-app` is now published under the `@qpqjs` scope, named after its folder: `quidproquo-core` is `@qpqjs/core`, `quidproquo-webserver` is `@qpqjs/webserver`, and so on. Two renames go beyond the prefix: `quidproquo-actionprocessor-awslambda` is now `@qpqjs/actionprocessor-aws`, and `quidproquo-deploy-awscdk` is now `@qpqjs/deploy-aws`, whose `qpqDeployAwsCdkUtils` export is now `qpqDeployAwsUtils`. Swap the names in package.json and in every import, deep imports included (`quidproquo-core/lib/...` becomes `@qpqjs/core/lib/...`), plus tsconfig `extends` (`@qpqjs/tsconfig/tsconfig.base.json`) and the eslint config import (`@qpqjs/eslint-config`). Action type strings keep their `@quidproquo-*` ids, so stored logs and older services still match. `FEDERATED_SHARED_PACKAGE_NAMES` is now `['@qpqjs/core', '@qpqjs/webserver']`, so a federation host and its remotes must move to the new names together.
- `quidproquo-deploy-webpack` is discontinued: there is no `@qpqjs/deploy-webpack`, and the old package stays at 0.1.x. Build with `@qpqjs/deploy-rspack`, which the CLI already uses and which has the same exports with `Rspack` in place of `Webpack` (`getWebpackConfigForQpq` becomes `getRspackConfigForQpq`, likewise for the build mode, runtime setup and federated remote config). A custom webpack config that relies on a webpack-only plugin has to stay on 0.1.x.
- `FEDERATED_SHARED_PACKAGE_NAMES` now lives in `@qpqjs/core` and is no longer exported from `@qpqjs/actionprocessor-aws`. Import it from core.
- An event doc definition (and so the registered `EventDocFunctions`) gains a `getServerEventTypes()` member, which `EventDocInvokableFunctions` requires. A hand-rolled functions object or test mock that answers dynamic-function calls by name must now answer `getServerEventTypes` (returning `[]` is the old behaviour).
- `AuthState` (`@qpqjs/web-react`) no longer has `password`, so the typed password never reaches the auth context. Drop `password` from any `AuthState` you build or pass to `authContext.Provider`; keep it only in the login form's own state.

## 0.1.34

- CloudWatch log groups for Lambda functions and API Gateway access logs now default to 7 days of retention instead of a year. Set `cloudWatchLogRetentionDays` on `defineAwsServiceAccountInfo` options to keep more (for example `365` for the previous behaviour). The next deploy applies the new retention to existing log groups, so older entries beyond the window are deleted.
- `preformNetworkRequest` no longer turns a failed request into a fake `500` response. It still resolves with any real HTTP response (any status), but now throws a `NetworkRequestError` (new export) when no response came back. Check `error.code` against `NetworkRequestErrorCode` (`timeout`, `unsupportedMethod`, `network`) instead of testing for `status === 500`. `executeNetworkRequest` throws `NetworkRequestError` with code `unsupportedMethod` for refused methods.
- `EventDocWorkspace` (what `createEventDocWorkspace` returns) gains `storeNames`, and `EventDocWorkspaceBuiltInApi` gains `askSyncHeadMoved`. Workspaces built by `createEventDocWorkspace` get both for free; only code that builds either object by hand (test doubles, a wrapper that re-declares the api) must add them.
- `defineWebSocketQueue` (and so `defineTenantedWebSocketQueue`) now also creates a subscriptions key-value store, `qpq-wsq-subs-<apiName>`, and a successful Authenticate clears that connection's subscriptions. A client that subscribes to topics must subscribe again after each `Authenticated` message; `useEventDocWorkspaceSync` does.
- `createEventDocDefinition` accepts `sync: { websocketApiName }`, and `createEventDocBackend` reads it, so server-authored appends made through a backend push head-moved like the built-in routes do. Previously only the routes option sent pushes, so appends made by service code (a signing step, a build worker) were silent. Move `sync` from the `defineEventDoc` / `defineTenantedEventDoc` options onto the definition; the routes option still works and overrides the definition's.
- `EventDocStore.syncWebsocketApiName` is now `syncWebsocketApiNames: string[]`, and `sync.websocketApiName` on a definition or routes option accepts a list, so one collection can push head-moved to several queues. `defineWebSocketQueue` gains `connectionAuthenticator` (an inline function that validates the token and settles the scope in place of a user directory; exclusive with `userDirectoryName`) and a sixth global, and the topic authoriser input gains `accessToken`. Code that switched on the old string field or asserted five queue globals needs updating.
- `EventDocWorkspaceSlotOperation` gains `rebase`: after a tail pull or resync the workspace drops pending events that no longer validate against the moved state and reports them on the slot error under that operation. Code that switches exhaustively over the operation needs the new case. `createEventDocWorkspaceBuiltInApi` and the workspace init/save/refresh/resync/syncHeadMoved stories now take the slot fold configs after the transport; only code calling them directly (rather than through `createEventDocWorkspace`) is affected.
- `askNetworkRequest` and `askApiRequest` now fail with `UnsupportedMethod` or `NetworkError` (alongside `Timeout`) when no response came back, instead of an unmapped generic error. Code that caught the generic error for a dead connection should catch the new error types.

## 0.1.33

## 0.1.32

- `EventDocSummaryView` (and so `EventDocSummary`) has a new required `eventId: number`, the event the view is folded through; `applyEventDocSummaryEvent` sets it on every event, so folded views carry it automatically. Code that builds a summary by hand (test fixtures, a custom `foldSnapshotViews` that assembles the summary itself) must add it: the projector now parses the fold's summary view with `eventDocSummaryViewSchema` and rederives the row from the log when it does not parse. Rows and snapshots stored before the field existed are handled the same way, on their next write. `askEventDocSummaryViewWrite` now returns `boolean` (false when a newer row refused the write) and every summary write is guarded on `eventId`; reserved lifecycle appends (publish, delete, restore, rename, recode, draft) write the summary row before the append returns, so a hook or a reader that follows the append sees the change without waiting for the stream projector.

## 0.1.31

- Every API request now yields the new `askRouteAuthValidationResolveContext` action, in the auth preamble and again when the story session is built. The Lambda and dev-server runtimes register its default processor through `getRouteAuthValidationActionProcessor`; a runtime that builds its own action processor list without that resolver must add it, or every route request fails.
- Building an API request's story session now fails the request when it errors, instead of running the route with no session (no user, no context). This only shows where a custom `askRouteAuthValidationDecode` or `askRouteAuthValidationResolveContext` override throws: the default processors never do. An override that used to fall back to an anonymous session now gets a failed request.
- `defineEventDocRoutes` (and so `defineEventDoc` and `defineTenantedEventDoc`) returns `[registrationSetting, routes]` rather than just the routes, and `defineEventDocAi` adds a registration setting after the AI's own config. Config used as returned is unaffected, since QPQ flattens nested arrays; code that indexes, filters or maps over these results must allow for the extra setting.

## 0.1.30

- `defineEmailSenderAllowList` addresses are now created as SES email identities by the deploy. If you already created one by hand in SES, delete it (or import it into the stack) before deploying, or the deploy fails because it already exists.
- `EventDocListConfig` has a new required `canCreate: boolean` field. Set it to `false` for collections the platform writes itself (no create route mounted), `true` otherwise.
- `cacheTtl` on `askAiPrompt`, `askAiPromptStream` and `defineEventDocAi` now defaults to `AiCacheTtl.Dynamic` instead of the provider default. On Bedrock the system prompt and saved history are cached for an hour (dearer write). Pass `AiCacheTtl.ProviderDefault` to keep the old behaviour.
- `AiReasoningConfig` is now `{ effort }` with `effort` required and `budgetTokens` removed. Replace `reasoning: { budgetTokens: n }` with `reasoning: { effort: AiReasoningEffort.X }`; on Claude 4.6 and older the effort maps to a token budget (Low 1,024, Medium 4,096, High 8,192, XHigh 16,384, Max 32,768).
- `defineEventDocAi` option `reasoningBudgetTokens` is now `reasoningEffort` (`AiReasoningEffort`, default `Medium`, `null` turns thinking off). Replace `reasoningBudgetTokens: 0` with `reasoningEffort: null`.

## 0.1.29

## 0.1.28

- `defineDevServerOptions` (`quidproquo-dev-server`) takes `{ views?: { port }, webEntries?: { <name>: { port } } }` instead of `{ port }`; `getDevServerOptions(...).port` is now `getDevServerOptions(...).views?.port`. `webEntries` lets a web entry (docs and the like) be hosted on its own port in the docker image; every entry without a port there is instead routed same-origin on the api port by its domain (root-domain entry at `/`, a subdomain entry at `/<subdomain>`), so there is no longer an "unhosted" entry left out of the image.
- The docker platform image (`qpq go` on a `platform: docker` deployment) is tagged `qpq-<deployment name>:<environment>` (was `qpq-<app folder>:<environment>`) and the data volume is `qpq-<deployment name>-data`. The printed run recipe and a `docker save` export command derive from the mappings. A docker deployment may set `platformSettings.portMappings` (comma-separated `host:container`; default is 80 to the site plus 8080, 8888 and 3001 to themselves); a container port the image does not listen on fails before the build.
- `getDevServerRspackConfig` (`quidproquo-deploy-rspack`) gains a `portableExternals` option; the docker image is built with it so bare externals resolve inside the container instead of to paths on the building machine.
- `FileStorageConfig` (`quidproquo-actionprocessor-node`) gains a required `secureUrlPublicPort: number`, the port secure file urls are generated with; code constructing one by hand (tests, custom dev-server setups) must add it, typically the same value as `secureUrlPort`. `DevServerConfigOverrides.fileStorageConfig`'s equivalent `secureUrlPublicPort` stays optional and defaults to `secureUrlPort`. An app can now set its dev server's ports via a new optional `ports: { api?, webSocket?, fileStorage? }` on `apps/<app>/devServer.config.ts`'s default export, overriding the 8080/8888/3001 defaults everywhere (local run, docker image, generated urls) instead of only in the generated entry.
- Docker deployments no longer require the file storage port mapping to be identity (`host === container`); the host port is instead baked into the image as `QPQ_PUBLIC_FILE_STORAGE_PORT` so secure urls carry the real externally-reachable port. `writeComposeFile` (`quidproquo-cli`) now requires a `publicFileStoragePort: number` option.
- `quidproquo-cli`'s docker helpers change shape for anything importing them directly: `DEV_SERVER_PORTS` (`lib/devServerPorts`) is replaced by `DEFAULT_DEV_SERVER_PORTS` plus `readDevServerPorts(appName)` (resolves the app's `devServer.config.ts` overrides); `BASE_CONTAINER_PORTS` is removed and `getContainerPorts(hosts)` becomes `getContainerPorts(devServerPorts, hosts)`; `getDefaultPortMappings(containerPorts)` becomes `getDefaultPortMappings(apiPort, containerPorts)`; `resolvePortMappings(deploymentName, settings, containerPorts)` becomes `resolvePortMappings(deploymentName, settings, apiPort, containerPorts)`.

- `apps/<app>/deploy.config.json` changes shape: `{ "prefix", "environments": { "<env>": { platform?, accountId?, region? } } }` becomes `{ "deployments": { "<name>": { "platform", "name", "environment", "feature"?, "platformSettings"?, "settings"? } } }`. `name` (the old `prefix`) and `environment` move onto each entry, aws identity moves under `platformSettings` (`accountId`, `region`), and an optional `settings` map of string values is delivered to `infrastructure.ts` as `DEPLOY_SETTING_<KEY>` env vars (read with the new `getDeploySetting` / `getDeploySettingOrDefault` from `quidproquo-core`). The file is now the source of truth: env vars and flags never override it, so a feature deployment is an entry with `feature` set rather than an `ACTOR_NAME` in the shell.
- `qpq` commands take `--deployment <name>` instead of `--env <name>`; `--platform` is removed (the platform comes from the entry). This applies to `go`, `go:docker`, `go:dev`, `go:dev:api`, `go:dev:web`, `synth`, `migrate`, `setup`, `publish`, `teardown` and `clear-resources`. With several entries and no selection, a headless run now exits instead of falling back to `ENVIRONMENT`. CI workflows passing `--env` must change.
- The env vars primed for service configs are `APPLICATION_NAME`, `ENVIRONMENT`, `FEATURE_NAME` (was `ACTOR_NAME`), `DEPLOY_NAME`, `DEPLOY_APP_NAME` and, for aws, `AWS_DEFAULT_ACCOUNT` / `AWS_DEFAULT_REGION`. Service-utils helpers should read `process.env.APPLICATION_NAME` for the application name instead of hardcoding it, and `process.env.FEATURE_NAME` for the feature.
- `quidproquo-deploy-awscdk`: `QpqAppDeployConfig`, `QpqAppDeployEnvironment` and `getQpqAppDeployConfig` are removed from this package. `getQpqAppDeployContext(root, appName, deploymentName)` replaces the `(root, appName, environment, actorName, envOverride)` signature; `QpqAppDeployContext` fields `prefix` and `actorName` become `name` and `feature`, and it gains `deploymentName` and `settings`. The generic CDK app requires `DEPLOY_NAME` alongside `DEPLOY_APP_NAME` and no longer reads `ENVIRONMENT`, `ACTOR_NAME` or `AWS_DEFAULT_*` as overrides.
- `findWorkspaceRoot` is removed from `quidproquo-deploy-awscdk`; the generic CDK app reads the workspace from cwd, which `qpq` always sets to the root. `quidproquo-config-aws` gains `getAwsServiceAccountInfosForDeployments(deploymentNames, moduleNames)`, which builds the cross-deployment rows for `defineAwsServiceAccountInfo` from deploy.config.json so account IDs are not repeated in service-utils.
- `quidproquo-config-aws` gains the deploy config reader (`getQpqAppDeployConfig`, `getQpqAppDeployment`, `validateQpqAppDeployConfig`, `primeDeploymentEnv`) and the aws narrowing (`QpqAwsPlatformSettings`, `QpqAwsAppDeployment`, `QpqAwsDeployEnvVar`, `validateAwsDeployment`, `primeAwsDeploymentEnv`); `quidproquo-core` gains the neutral types (`QpqAppDeployConfig`, `QpqAppDeployment`, `QpqAppDeploymentBase`, `QpqAppDeploySettings`, `QpqDeployEnvVar`). `QpqPlatformDriver.primeDeployIdentity(target): string[]` (quidproquo-cli) is replaced by `prepareDeployment(deploymentName, deployment): void`, which throws on an incomplete entry; `setupSteps` takes a deployment name instead of an environment.

## 0.1.27

- A KVS query or scan on a scoped store now refuses a `nextPageKey` that wasn't issued under the caller's scope (an edited key, or one replayed from another tenant), failing with `InvalidScope` (new `InvalidScopeErrorCode.pageKeyOutOfScope`) instead of reaching the store. Honest paging is unaffected. On the dev server the page key now records the scope that issued it, so a key issued before this change can't continue a scoped listing.
- The eventDoc list (`askEventDocListPage` and the collection list route, `quidproquo-features`) now reads newest first through the collection's `(type, updatedAt)` index instead of the table's id order. It names the index with the new `indexName` option on `askKeyValueStoreQuery` (`quidproquo-core`), which forces a declared index by its `name` and fails with the new `IndexNotFound` error type for an undeclared one. An index definition gains an optional `name`, defaulting to its partition key attribute (so existing indexes keep their deployed names); the resolved `KvsIndex` type now always carries `name`, so code building a `KvsIndex` by hand must set it. `defineKeyValueStore` throws when two indexes share a name, which is what two indexes on the same partition key without an explicit `name` now do. Without an `indexName` option, a query runs against the table if its keys cover every attribute in the key condition, else the first index whose keys do, so `type = X AND updatedAt > Y` now reaches a `(type, updatedAt)` index instead of failing against the table. A `nextPageKey` issued before the change can't continue a list after it (DynamoDB refuses a table cursor on an index query), so clients should restart paging. On the dev server, a query that resolves to a GSI now reads in that index's sort key order and skips rows missing its keys, as it does deployed.
- Scoped key value stores (`defineKeyValueStore` with `scoped: true`, `quidproquo-core`) now support GSIs. On AWS a GSI whose partition key isn't the table pk is keyed on a hidden `@@QPQGSI_<attribute>@@` attribute holding the scope-composed value; the index keeps its name and sort key. An existing scoped store that already declares such an index needs two deploys (remove the index and deploy, then re-add it and deploy), because CloudFormation can't change a GSI's key schema in place, and rows written before the new index exists only appear in it once rewritten. New rules on every backend: pk values can't contain `@@QPQ` (previously only the full `@@QPQSCOPE@@`; `KVS_RESERVED_MARKER` is now `@@QPQ`). On a scoped store, attribute names can't contain `@@QPQ`, a GSI partition key value must match its declared type, a GSI partition key can only be Set, SetIfNotExists or Removed as a whole (Increment, Add, Delete and nested paths are refused), and a key condition on a GSI partition key must use `=`; each fails with `InvalidScope` and one of the new `InvalidScopeErrorCode` members `reservedAttribute`, `indexKeyType` or `unsupportedOperation`. `defineKeyValueStore` throws for a scoped store with a binary index partition key.
- The DynamoDB scope composition helpers leave `quidproquo-core` and become internal to `quidproquo-actionprocessor-awslambda`: `KVS_SCOPE_DELIMITER`, `composeScopedKvsValue`, `decomposeScopedKvsValue`, `stripScopedKvsValue`, `stripScopedKvsItem`, `composeScopedKvsQueryOperation`, `composeScopedKvsQueryOperationOrThrow`, `validateScopedQueryConstrainsPkOrThrow`, `buildKvsScopeExclusionCondition`, `buildKvsScopeBeginsWithCondition`, `createScopedKvsTranslator`, `getScopedKvsTranslatorOrThrow` and the `ScopedKvsTranslator` type. Core keeps the backend-neutral scope rules: `resolveScopedKvsStoreOrThrow`, the existing `validateScopedKvs*OrThrow` checks, and the new `KVS_RESERVED_MARKER`, `validateKvsPkValueForScopeOrThrow`, `validateKvsKeyConditionForScopeOrThrow` and `validateKvsFilterForScopeOrThrow`. Stored data and runtime behaviour are unchanged.
- `EventDocFunctions` (`quidproquo-features`) requires a new `getSnapshotCacheKey: () => string` member; the object `createEventDocDefinition` returns carries it, so only hand-built functions objects and test doubles that answer `DynamicFunctionsActionType.Execute` by member name need to add it (answer `''` for the legacy layout). The snapshot data stories `askEventDocSnapshotWrite`, `askEventDocSnapshotViewsWrite`, `askEventDocSnapshotBaseLatest`, `askEventDocSnapshotSeedLatest` and `askEventDocSnapshotStateResolve`, and the key builders `eventDocSnapshotPk`/`eventDocSnapshotPath`, take the collection's `snapshotCacheKey` as a trailing argument (resolve it with `askEventDocSnapshotCacheKeyResolve`). `EventDocSnapshotBase` gains an optional `snapshotCacheKey`, and `askEventDocWorkspaceInit`/`createEventDocWorkspaceBuiltInApi` take the per-slot keys as a trailing optional argument. Snapshot rows and blobs are unchanged for a collection that declares no key.

## 0.1.26

- `QpqWebserverEmailReceiverConstruct` (`quidproquo-deploy-awscdk`) is renamed to `QpqApiWebserverEmailReceiverConstruct` (its props type to `QpqApiWebserverEmailReceiverConstructProps`) and moves from the Inf stack to the Api stack. It now only accepts a storage drive owned by the same service (`getOwnedStorageDrives`) instead of any declared drive, throwing `"...which this service does not own"` (was `"...which this config does not declare"`) for a drive owned elsewhere.
- `defineStorageDrive` and `defineKeyValueStore` (`quidproquo-core`) gain a `scoped` option. When set, the drive/store now enforces the flag at call time: any file or KVS action against a `scoped` resource with no scope, or against an unscoped resource with a scope, throws `InvalidScopeError` (new codes `scopeRequired`/`notScoped`) instead of silently reading/writing the unpartitioned rows. `defineStorageDrive` also now throws at config time if `scoped` and `copyPath` are both set. Code relying on mixing scoped and unscoped calls against the same drive/store must either declare it `scoped` and always pass a scope, or drop the scope. `StorageDriveEvent` gains an optional `scope` field, populated when the drive is scoped.
- The `encryption: boolean` option on `defineStorageDrive` and `defineKeyValueStore` (`quidproquo-core`) is replaced by `cryptoKeyName?: string`, naming a `defineCryptoKey` to encrypt the resource with; the settings' `encryption` field is now `cryptoKeyName`. Every drive and store stays encrypted with the provider's managed keys when it is omitted. `defineAwsKmsKey` (`quidproquo-config-aws`) and `getAwsKmsKeys`/`getAwsKmsKeyForStorageDrive`/`getAwsKmsKeyForKeyValueStore` are removed: a key is provisioned by `defineCryptoKey` rather than bound by ARN. `QpqCoreStorageDriveConstruct` and `QpqCoreKeyValueStoreConstruct` (`quidproquo-deploy-awscdk`) take a resolved `cryptoKey` prop (see `resolveCryptoKeyForResource`) and throw at synth when the config names a key none was resolved for. A foreign key's owning service must be deployed before a service that encrypts with it.
- Tenant membership roles (`quidproquo-features`) move from a fixed `TenantMembershipRole` (`owner`/`member`) enum to an app-defined role catalog + direct permission grants. `TenantMembershipRole` is removed. `TenantMembership.role` is replaced by `roles: string[]` and a new `grants: TenantPermissionGrant[]` field, plus `rolesUpdatedAt`/`rolesUpdatedByUserId`. `TenantMember.role` becomes `roles: string[]`. `TenantMemberUpdateRequest.role` is removed (role assignment now has its own route); only `disabled` remains. `askTenantLinkMember` takes `roles: string[]` instead of a single `TenantMembershipRole`. `defineTenant` gains an optional `roles: { catalog?: TenantRoleCatalog; creatorRoles?: string[] }` option; the built-in `tenantAdmin` role (holding `tenant:members:manage` and `tenant:roles:assign`) replaces the old `owner` role and may not be redefined. `creatorRoles` (default `[tenantAdmin]`) sets what a tenant's creator is seeded with; every code must be in the catalog and at least one must hold `tenant:roles:assign`, checked at config time. `askTenantRolesConfigRead` now returns `{ catalog, creatorRoles }` instead of the bare catalog; code destructuring its result needs `const { catalog } = yield* askTenantRolesConfigRead()`. Code reading `membership.role`/`member.role` or building a `TenantMemberUpdateRequest` with `role` must migrate to the `roles` array and the new role-assignment route.
- `defineTenantedEventDoc` (`quidproquo-features`) collections now require a permission inside a tenant: every route checks `eventDoc:<storeName>:<action>` (`read`/`create`/`write`/`delete`) against the caller's tenant roles/grants, refusing with `Forbidden` if missing. Grant it via `defineTenant`'s `roles.catalog`, built from `eventDocPermissions(storeName)`. `createTenantedRouteDefinition`'s config gains an optional `permission` (`{ permission, resourceIdParam?, allowPersonalScope?, message? }`); a route with no `permission` stays membership-only, and a route with `permission` set now refuses a personal-scope (no tenant header) caller unless `allowPersonalScope` is set.
- The tenant collection (`quidproquo-features`) now lives under its own `TENANT#<id>` scope from creation instead of the creator's ambient scope, so a tenant is edited from inside itself (header + membership + `eventDoc:tenants:*` permission) rather than by whoever created it. `TenantRecord.scope` is removed; `getLogo` always presigns in the tenant's own scope, no fallback needed. Deployed tenants created before this change have their doc homed in the creator's old scope and must be migrated to `TENANT#<id>` to remain reachable.
- Tenant ids (`quidproquo-features`) are now the branded `TenantId` type instead of plain `string`, on `TenantRecord.tenantId`, `TenantMembership.tenantId`, `TenantResolvedRequest.tenantId` and every tenant story's `tenantId` parameter (`askTenantMembershipGet`, `askTenantMemberList`, `askTenantMemberAdd`, `askTenantMemberRemove`, `askTenantMemberUpdate`, `askTenantMemberRolesSet`, `askTenantValidateMembership`, `askTenantMembersWithPermission`, `askTenantLinkMember`, `askTenantRecordGet`, `askTenantLogoDownloadUrl`, `askTenantAssertCallerMayManageMembers`, and others). A plain `string` no longer type-checks where a `TenantId` is expected. Brand an id arriving on a request (header, path param, WebSocket claim) with `askTenantIdParse` (throws `BadRequest` on an invalid one); brand an id the system already minted or stored with `toTenantId`.
- `TenantCallerMembership` (`quidproquo-features`) gains a required `effectiveGrants: TenantPermissionGrant[]` field alongside the existing `permissions` list, returned by the `GET` membership route. Code constructing a `TenantCallerMembership` by hand must add it (e.g. via the new `tenantMembershipEffectiveGrants` helper).
- `defineEmailReceiver` (`quidproquo-webserver`) now returns a `QPQConfig` fragment instead of a bare `EmailReceiverQPQWebServerConfigSetting`, and owns its storage drive: `options.storageDriveName`/`options.keyPrefix` are replaced by a required `options.onEmail: QpqFunctionRuntime`, run once per message with an `EmailReceivedEvent` (`{ message: EmailMessage }`) instead of a raw drive object to parse yourself. Delete any `defineStorageDrive` declared for the receiver and move the handler's parsing logic into `onEmail`, reading `message` directly instead of calling `askEmailParse` on a `StorageDriveEvent`'s object. `EmailReceiverQPQWebServerConfigSetting.keyPrefix` is removed in favor of `onEmailFunctionName`.

## 0.1.25

- `EventDocAiState` (`quidproquo-features`) replaces `streamParts: AiStreamPart[]` with `streamSegments: EventDocAiMessageSegment[]` and `isStreaming: boolean`; the in-flight reply is now pre-folded rather than a raw part list. Code reading `state.streamParts` directly (e.g. calling `mergeStreamParts` on it) should read `state.streamSegments` instead. `EventDocAiToolUse` gains an optional `toolCallId` field.
- `EventDocFunctions` (`quidproquo-features`) now requires `validateEvent`; it was previously optional. A collection registered without one no longer compiles - provide a validator (a rule set with no rules can pass `() => null`). `askEventDocValidateAppend`/`askEventDocValidateAppendRun` now also fold the candidate against the registered `foldDocumentState` and throw `Invalid` if the fold cannot read it, so append-time validation always runs against a schema version the document can fold; `askEventDocValidateAppend` now returns the folded state instead of `void`.

## 0.1.24

- `EventDocEventValidators` (`quidproquo-features`) is now keyed by the doc's effect types (typed against `EventDocEventValidators<View, TheDocsEffects>`) instead of a plain `Record<string, EventDocEventValidator>`. A validators map with a key outside the doc's effects union (typos included) or a rule reading `event.payload.data` typed for the wrong effect no longer compiles; the `'*'` fallback key still works. `EventDocEventValidator` gains a second generic `TData` for the event's payload data.
- A signing key (`defineSigningKey`) declared with `owner` pointing at another module (a foreign, verify-only declaration) can no longer sign. On AWS, `kms:Sign` is granted only to the owning service's role; the dev server's `askCryptoSign`/`askCryptoSignJwt` now return `KeyUnavailable` for a foreign key. `kms:GetPublicKey`/`askCryptoVerify`/`askCryptoVerifyJwt` are unaffected. If your code relied on signing through a foreign declaration, move that call into the owning service.

## 0.1.23

## 0.1.22

- Tenant membership storage (`quidproquo-features`) is unified into a single `TenantMembership` record replacing the separate user/tenant link tables. `askUserTenantLinksGet`, `askUserTenantLinksUpsert`, `askTenantMemberLinksGet`, `askTenantMemberLinksUpsert`, `askTenantResolveOwnerUserId`, and `askTenantUnlinkMember` are removed, along with the `UserTenantLinks` and `TenantMemberLinks` types. Use `askTenantMembershipGet`, `askTenantMembershipWrite`, `askTenantMembershipDelete`, `askTenantMembershipsForUser`, and `askTenantMembershipsForTenant` against the new `TenantMembership` model instead. The underlying KVS store also changes shape (`USER_TENANT_LINKS_STORE`/`TENANT_MEMBER_LINKS_STORE` become one `TENANT_MEMBERSHIPS_STORE` keyed by `userId`/`tenantId` with a `tenantId` GSI), so existing deployed tenant data needs a migration.

## 0.1.21

## 0.1.20

- Domains are redone around a root list and an app-owned hostname shape (see the Domains docs page). `defineDns` (`quidproquo-webserver`) takes `rootDomains: string | string[]` (primary first) and its setting is `{ rootDomains, hosts? }`; `dnsBase` is gone. The `rootDomain` parameter/field is removed from `defineApi`, `defineWebsocket`, `defineEmailSender` (now takes no arguments), web entry `WebDomainOptions`, `DomainProxyDomainOptions`, core `defineUserDirectory` `dnsRecord`, and the `quidproquo-features` wrappers `defineAdminSettings(logServiceName, advancedSettings?)`, `defineWebSocketQueue(eventBusName, apiName, advancedSettings?)` and `defineTenantedWebSocketQueue`. Roots come only from `defineDns`.
- `getDomainName`, `getDomainRoot`, `resolveDomainRoot`, `getEnvironmentDomainName`, `getBaseDomainName`, `getServiceDomainName`, `constructServiceDomainName`, `constructEnvironmentDomainName`, `resolveApexDomainNameFromDomainConfig`, `getDnsConfigs` and `convertContentSecurityPolicyEntryToString` (`quidproquo-webserver`) are removed, as is the `askGetDomainRoot` story. Use `getRootDomains`, `resolveHosts(qpqConfig, target, resolver?)`, `resolvePrimaryHost`, `resolveHostForRoot`, `resolveOrigins`, `findRootDomainForHost` and the `askDnsResolveHosts` action instead. The hostname shape is a `DomainResolver` (`quidproquo-webserver`) that `defineDns` points at through a `QpqPureFunction` pointer (`{ basePath, relativePath, functionName }`, new in `quidproquo-core`; `QpqFunctionRuntimeAdvanced` now extends it). The tooling `require`s it (`requireDomainResolver` in `quidproquo-deploy-awscdk`), the runtime loads it through the dynamic module loader (`loadDomainResolver`; the pointer joins `getAllSrcEntries`), and `getCorsHeaders`, `getAllowedOrigins`, `buildOpenApiDocument` and `resolveHostForRequestHost` take the loaded resolver as a trailing argument.
- `defineDomainCertificate` (`quidproquo-config-aws`) is now `(region, targets: DomainTarget[], options?)`: one certificate per region covering every root, published under the app-keyed SSM parameter `/qpq/domain/certificate-arn/<region>/<app>-<env>[-<feature>]`. `getDomainCertificateArnSsmParameterName(region, qpqConfig)` and `lookupDomainCertificate(scope, certRegion, qpqConfig, idSuffix)` change accordingly. Existing per-root cert stacks (`<prefix>-cert-<root>`) become orphans: delete them by hand after every service has redeployed onto the new parameter. A host's Route53 zone is derived from the resolver output: the root's site root when the host sits under it, otherwise the root itself.
- `defineEmailSenderAllowList` (`quidproquo-config-aws`) takes only the address list; `getEmailSenderAllowedAddresses(qpqConfig)` drops its domain argument.
- `defineSubdomainRedirect`'s `addEnvironment` / `addFeatureEnvironment` flags no longer prefix the target: a bare `redirectUrl` that is a declared root redirects to that root's site root under the resolver, any other bare host is used literally, absolute urls redirect as-is. The redirect lambda now reads `redirectBaseUrl` / `appendPath` from its env instead of `redirectConfig`.
- `deploy.config.json` loses `domain` and `QpqAppDeployContext` loses `domain`: roots live only in `defineDns`, which the bootstrap fragment now declares itself (normally from the same constant the services use).
- `SubdomainName` (`quidproquo-deploy-awscdk`) takes `{ target, rootDomain }` instead of `{ subdomain, apexDomain, rootDomain }`; every domain-bearing construct now creates its resources on every root, the primary keeping today's logical ids and extra roots getting `-<root>` suffixed ids.

- `askKeyValueStoreUpsert` and `askKeyValueStoreUpsertMany` (`quidproquo-core`) gain a new `WriteContention` error type, and a lost race against an in-flight transaction on the item now throws that instead of `Conflict`. Code that catches `errorType.Conflict` expecting to also cover the transient transaction-race case must add `errorType.WriteContention` alongside it (transient, safe to retry) and treat `Conflict` as final (the item already exists).
- `defineOpenApi`, `askGetOpenApiSpec`, `OpenApiSpecActionType`, and `getAllOpenApiSpecs` (`quidproquo-webserver`) are removed with no replacement; drop any config or route code depending on them.
- `dynamicRoute`, `createRouteDefinition`, and `createTenantedRouteDefinition` (`quidproquo-features`) take a `DynamicRouteConfig` object as their third argument instead of a bare known-errors map: `usersRoute(['POST', '/x'], handler, { [ErrorEnum.X]: 401 })` becomes `usersRoute(['POST', '/x'], handler, { knownErrors: { [ErrorEnum.X]: 401 } })`. Handlers can also add a third `input` parameter (`{ body, query }`, parsed against an optional `schema.body`/`schema.query` zod schema) if they want validated request data.
- `EventDocEventMetadata.eventId` (`quidproquo-features`) is now a `number` (the event's contiguous log position, starting at 0) instead of a sortable-guid `string`. Anything comparing, storing, or serializing an `eventId` as a string must switch to numeric comparison/arithmetic.
- `askEventDocValidateAppend` (`quidproquo-features`) now takes `(event, state)` instead of `(modelId, event)`; it no longer resolves document state itself, so callers must resolve and pass the state.
- `defineAwsGithubDeployRole` (`quidproquo-config-aws`) gains a `trustNameForm` option, defaulting to `false` once `ownerId`/`repositoryId` are given: the name-form OIDC subject (`repo:<owner>/<name>:...`) is no longer trusted alongside the immutable-id form unless explicitly requested. The deployed role's permissions also shrink from `AdministratorAccess` to only what a deploy needs (assume the CDK bootstrap roles, read/write this app's S3 buckets, read the deploy SSM parameters); a workflow that relied on the broader access must be re-scoped.

## 0.1.19

- `defineRecurringSchedule` (`quidproquo-core`) takes a structured `ScheduleRecurrence` instead of an AWS cron string: `defineRecurringSchedule('0 0 3 * * ? *', runtime)` becomes `defineRecurringSchedule({ dailyAtUtc: { hour: 3, minute: 0 } }, runtime)`. The variants are `{ everyMinutes }` (must divide 60), `{ everyHours, atMinute? }` (must divide 24), `{ dailyAtUtc }`, `{ weeklyAtUtc }` and `{ monthlyAtUtc }`, all UTC. An interval that cannot be scheduled evenly now throws an `InvalidScheduleRecurrenceError` while the config is evaluated. Cron is no longer a core concept: `renderAwsCronExpression` in `quidproquo-deploy-awscdk` is the only place that knows the EventBridge dialect, which is what lets the dev server fire the same schedules locally.
- `ScheduleQPQConfigSetting.cronExpression` (`quidproquo-core`) is replaced by `recurrence: ScheduleRecurrence`. Anything reading the setting to get a cron string should call `resolveScheduleFields(setting.recurrence)` and render from that.
- `awaitQueueIdle` (`quidproquo-dev-server`) is renamed to `awaitDevServerIdle` and moves from `implementations/queueImplementation` to `logic/inFlight/inFlightWork`. It is still exported from the package root, and now waits on kvs-stream projections and storage-drive handlers as well as queue messages, so the old name no longer described it. No shim is kept: rename the call.
- Every `*Implementation` function (`quidproquo-dev-server`: `apiImplementation`, `queueImplementation`, `webSocketImplementation`, `fileWatcherImplementation`, `fileStorageImplementation`, `kvsStreamImplementation`, `serviceFunctionImplementation`, `eventBusImplementation`) now **resolves once its subsystem is up**, returning a `DevServerPluginStop` (or `null` when it owns no resource), instead of never resolving. Four of them used to end in `await new Promise(() => {})` so a caller's `Promise.all` would not resolve; anything relying on that must now park itself. They are composed through the new internal `DevServerPlugin` contract (`DEV_SERVER_PLUGINS`), which is where a subsystem's teardown and its shutdown phase are declared.

## 0.1.18

- `askRouteAuthValidationDecode` (`quidproquo-webserver`) now returns a `RouteAuthDecodeResult` tri-state (`{ outcome: RouteAuthDecodeOutcome.notApplicable }` / `{ outcome: RouteAuthDecodeOutcome.valid, decodedAccessToken }` / `{ outcome: RouteAuthDecodeOutcome.invalid }`) instead of `DecodedAccessToken | null`, and the action is now always yielded regardless of whether `routeAuthSettings.userDirectoryName` is set. A custom processor implementing this action must return the new shape (`notApplicable` for "no token auth configured", `invalid` for a failed/absent token, `valid` with `decodedAccessToken` on success) instead of `null`/a decoded token.

## 0.1.17

- `HTTPNetworkResponse` (`quidproquo-core`, returned by `askNetworkRequest`) gains a required `setCookies: string[]` field carrying every raw `Set-Cookie` line in order. Code constructing an `HTTPNetworkResponse` by hand must add this field (`[]` if not applicable).
- `askClaudeAiMessagesApi`, `ClaudeAiActionType`, `defineClaudeAI`, `ClaudeAIModelSize`, `ClaudeAIQPQConfigSetting`, `QPQConfigAdvancedClaudeAISettings`, and `getAllClaudeAiConfigs` (`quidproquo-core`) are removed with no direct replacement. Use the provider-agnostic `askAiPrompt`/`askAiPromptStream` actions with `defineAi` instead, or call the Anthropic API yourself via `askNetworkRequest`.
- `ConfigGetSecretErrorTypeEnum` (`quidproquo-core`) is removed; use `askConfigGetSecret.errorTypeEnum` instead (e.g. `askConfigGetSecret.errorTypeEnum.ResourceNotFound`).
- `ConfigGetSecretActionPayload`, `ConfigGetSecretAction`, `ConfigGetSecretActionProcessor`, and `ConfigGetSecretActionRequester` types (`quidproquo-core`) are removed; a processor should type its handler as `ProcessorFor<typeof askConfigGetSecret>` instead.

## 0.1.16

- `defineWebsocket`'s `uniqueKey` (`quidproquo-webserver`) changes from `` `${apiSubdomain}.${rootDomain}` `` to `apiSubdomain` alone. This is the setting's CDK construct/logical id, so a service redeploying after this change will rename (recreate) its WebSocket API resources; no code change is required, but expect a resource replacement on the next deploy.

## 0.1.15

- `defineEventDoc(options)` (`quidproquo-features`) is replaced by `defineEventDoc(functions, runtime, options)`: `functions` is the collection's `EventDocFunctions` object (`{ storeName, type, foldSnapshotViews, collectReferences, render? }` — a saved `EventDocDefinition` satisfies it directly), `runtime` is a `QpqFunctionRuntime` path to that same exported object, and `options` drops `storeName`/`type` (now read off `functions`) along with `eventValidator`, `eventRenderer`, `referenceResolver`, and `snapshotFold` (now members of `functions`, registered as a whole). `defineTenantedEventDoc` changes the same way. A collection with no functions object (no render/references/snapshots) should compose `defineEventDocSummary` + `defineEventDocRoutes` directly instead of calling `defineEventDoc`.
- `EventDocRoutesOptions` (the options `defineEventDocRoutes` takes) drops `eventValidator`, `eventRenderer`, `referenceResolver`, and `snapshotFold`. `GET {basePath}/{id}/render` and `GET {basePath}/{id}/references` are now always mounted and resolve their behaviour from the collection's registered `EventDocFunctions` object (looked up by `eventDocFunctionsName(storeName, type)`) instead of per-route inline-function names.
- `defineEventDocSummary`'s `options.snapshotFolds: Record<string, string>` is renamed to `options.snapshotFunctions`, and its values are now `defineDynamicFunctions` names (an `EventDocFunctions` object's registration) instead of `defineInlineFunction` names.
- `buildEventDocStore`'s options (`EventDocStoreOptions`) and the `EventDocStore` it returns drop `eventValidator`, `eventRenderer`, and `referenceResolver`.
- `EventDocTransferCollection` (`quidproquo-features`) drops `referenceResolver`. `defineEventDocTransfer`'s `collections` option now takes `EventDocTransferCollectionSource[]` instead of `EventDocTransferCollection[]` — each entry can be a live `EventDocFunctions` object, a collection-list entry carrying one under `functions`, or a bare `{ storeName, type, onPublish?, onAppend? }` registry entry.
- `EventDocDefinition.foldSnapshotViews` (the object `createEventDocDefinition` returns, `quidproquo-features`) now takes an optional second
  `seedViews: EventDocSnapshotViews` argument and returns `Nullable<EventDocSnapshotViews>` instead of `EventDocSnapshotViews`. A registered
  `snapshotFold` inline function that calls `definition.foldSnapshotViews(events)` and returns the result directly must widen its return type to allow
  `null` (it can now be invoked with just the log gap plus a prior snapshot's `seedViews`, and declines by returning `null` to force a from-scratch
  retry).
- `createEventDocDefinition`'s saved-doc config drops top-level `foldReducer`, `createInitialViewState`, and `migrations` in favor of `versions`: an
  array of `{ version, views }` entries, oldest first, where `views` is a map keyed by view name (every saved doc must declare a `document` view).
  The base entry's view supplies `{ foldReducer, createInitialViewState }`; every later entry's view supplies `{ foldReducer, migrateFromPrevious }`
  instead of a separate `migrations: { [version]: fn }` map. `schemaVersion` must equal the last entry's `version`, and every non-base entry must
  declare exactly the same view names as the base — both are now asserted at definition time instead of failing silently later.
- The object `createEventDocDefinition` returns no longer has a top-level `fold`; fold via `definition.views.document.fold(events)` (or
  `views.<name>.fold(events)` for any other declared view). Update every call site that used `definition.fold(events)`.
- `foldEventDocLogStep` (`quidproquo-features`) now returns `[state, accepted: boolean]` instead of just `state`. Callers assigning its return value
  directly must destructure the tuple.
- `buildVersionRoutedReducer` (`quidproquo-features`) now throws when an event's version has no registered reducer, instead of silently returning
  `[state, false]`. This should only surface a previously-inert bug (an incomplete version registration); there is no supported way to opt back into
  the silent-skip behavior.
- `createEventDocDefinition` now provides a built-in `summary` view on every definition, folded from the reserved lifecycle events. A `versions`
  entry that declares its own view named `summary` now throws at definition time; rename that view.
- `foldEventDocSummary(type, events)` (`quidproquo-features`) drops the `type` param: call it as `foldEventDocSummary(events)`. It now returns an
  `EventDocSummaryView` (no `type` field) instead of `EventDocSummary`; stamp `type` onto the result yourself if you need the stored shape.
- `createEventDocSummarySeed(type)` (`quidproquo-features`) drops the `type` param and now returns `EventDocSummaryView` instead of `EventDocSummary`.
- `eventDocSummarySchema` (`quidproquo-features`) is now the STORED shape (with `type`); the plain view (no `type`) is the new `eventDocSummaryViewSchema`/`EventDocSummaryView`. Code that validated a fold result without a `type` field against `eventDocSummarySchema` should switch to `eventDocSummaryViewSchema`.
- `EventDocAcceptance`, `createEventDocAcceptance`, and `recordEventDocAcceptance` (`quidproquo-features`) are removed with no replacement. Retry
  dedup and the schema-version floor are now read straight off the folded state (`EventDocDocument.recentClientMessageIds`, `schemaVersion`) instead
  of loop-local bookkeeping; there is nothing for a caller to construct or thread through anymore.
- `rejectEventDocEvent(event, state, acceptance, validators)` (`quidproquo-features`) drops the `acceptance` parameter: call it as
  `rejectEventDocEvent(event, state, validators)`.
- `foldEventDocLogStep`'s config (`FoldEventDocLogStepConfig`, `quidproquo-features`) drops the `acceptance` field; a step reads its acceptance rules
  off the `state` it is passed instead.
- `EventDocFunctions` / `EventDocDefinition` / `EventDocInvokableFunctions` (`quidproquo-features`) gain two new required members: `foldDocumentState:
  (events, seedState?) => unknown` (the latest-shaped document view at one point, resumable from a stored snapshot's document state) and
  `collectReferencesFromState: (state) => EventDocLink[]` (the links the current state depends on). Any hand-written `EventDocFunctions` object (not
  produced by `createEventDocDefinition`, which now supplies both automatically) must implement them.
- `EventDocRenderInput` (`quidproquo-features`) drops `events: EventDocEvent[]` in favor of `state: unknown` — a registered `render` function must
  read `input.state` (already folded, latest-shaped) instead of folding `input.events` itself.
- `EventDocOnAppendInput` and `EventDocOnPublishInput` (`quidproquo-features`) drop `events: EventDocEvent[]` in favor of `state: unknown` and a new
  `previousState: unknown` — a registered `onAppend`/`onPublish` inline function must read `input.state`/`input.previousState` (already folded,
  latest-shaped, snapshot-seeded) instead of folding `input.events` itself.
- `EventDocBackend` (`quidproquo-features`, the object `createEventDocBackend` returns) renames `askEventsAsOf(id, clock)` to
  `askDocumentStateAsOfTime(id, clock)` and adds `askDocumentStateLatest(id)`; both now return `Nullable<EventDocDocumentStateAtEvent>`
  (`{ eventId, state }`) instead of `EventDocEvent[]`. `askPublishedEventsAsOf` is removed with no replacement — use `askPublishedVersionAsOf` and
  read `.state` instead. `askPublishedVersionAsOf` now returns `Nullable<EventDocVersionState>` (`{ version, state }`) instead of
  `Nullable<EventDocVersionSlice>` (`{ version, events }`).
- `askEventDocEventsAsOf`, `askEventDocPublishedEventsAsOf`, and `askEventDocSnapshotAtEvent` (`quidproquo-features`) are removed. Use
  `askEventDocDocumentStateAsOfTime`/`askEventDocDocumentStateLatest`/`askEventDocDocumentStateAsOf` (return folded state, not raw events) and
  `askEventDocProjectAtEvent` respectively.
- `askEventDocPublishedVersionAsOf` (`quidproquo-features`) now returns `Nullable<EventDocVersionState>` (`{ version, state }`) instead of
  `Nullable<EventDocVersionSlice>` (`{ version, events }`).
- `askEventDocReferences` (`quidproquo-features`) is now the full-history walk only (used by the transfer export); the references route uses the
  new `askEventDocReferencesFromState(docId)` instead. A caller that wants "what does the document reference right now" should switch to the new
  function.
- `EventDocVersionSlice` (`quidproquo-features`, `{ version, events }`) is replaced by `EventDocVersionState` (`{ version, state }`).
- `EventDocWorkspaceTransport` (`quidproquo-features`) gains a required `askFetchEventsPage: (identity, request?) => AskResponse<QpqPagedData<EventDocEvent>>`
  member — the history panel's paged, newest-first read. A hand-written transport must implement it alongside the existing `askFetchEvents`.
- `EventDocWorkspaceBuiltInApi` (`quidproquo-features`) gains a required `askLoadOlderHistory: (slotKey?) => AskResponse<void>` member.
- `EventDocWorkspaceState.fullHistory` (`quidproquo-features`) changes from `Record<string, Nullable<EventDocEvent[]>>` to
  `Record<string, Nullable<EventDocWorkspaceHistoryPage>>` (`{ events, nextPageKey? }`, newest-first, paged) — code reading a slot's `fullHistory`
  directly as an event array must read `.events` instead.
- `askUIEventDocWorkspaceSetFullHistory(slotKey, events)` (`quidproquo-features`) is now `askUIEventDocWorkspaceSetFullHistory(slotKey, history)`,
  taking `Nullable<EventDocWorkspaceHistoryPage>` instead of `Nullable<EventDocEvent[]>`. `EventDocWorkspaceSetFullHistoryEffect`'s payload renames
  `events` to `history` with the same type change.

## 0.1.14

- `EventDocSavedDefinitionConfig.validate?: EventDocEditorValidator` (`quidproquo-features`, the config passed to `createEventDocDefinition`) is
  replaced by `validators?: EventDocEventValidators<TView>`, a registry keyed by event type (`(event, state) => Nullable<string>`, `state` being the
  folded view) rather than one function over the raw event list. Convert a hand-written `validate` into per-type entries; the universal lifecycle
  guard is now composed in automatically (merged with the supplied `validators`, or applied alone if `validators` is omitted) instead of being
  something a custom `validate` had to reimplement or call into.
- `EventDocEditorValidator` (`quidproquo-features`) changes shape from `(event, events: EventDocEvent[]) => Nullable<string>` to
  `(event, state: unknown) => Nullable<string>`: it now receives the already-folded document state instead of the raw event log. A hand-written
  validator that folded its own list must fold once upstream and pass the state through instead.
- `createEventDocEventValidator(fold, domainValidators)` (`quidproquo-features`) drops the `fold` parameter: call it as
  `createEventDocEventValidator(domainValidators)`. The returned validator now takes the folded state directly (see `EventDocEditorValidator` above)
  rather than folding the event log itself.
- `EventDocWorkspaceTransport` (`quidproquo-features`) gains a required `askFetchBootstrap: (identity) => AskResponse<{ base, events }>` member. A
  hand-written transport (anything other than the built-in `eventDocWorkspaceApiTransport`) must implement it: the opening load's newest fold base
  plus the events after it, or `{ base: null, events }` with the whole log when there is no usable base.
- `EventDocUnsavedDefinitionConfig.validate` is removed with no replacement; unsaved (session-only) docs no longer accept a validator.
- The reserved lifecycle guard (and any `validators` supplied) is now enforced by the fold itself, not just the editor pre-flight — a document
  folded from a stored log that contains an event the guard rejects (e.g. an edit appended after publish) now ignores that event instead of applying
  it. Code relying on the fold applying every event in the log regardless of legality should re-check folded output against expectations.
- `defineQueue`'s `batchWindowInSeconds` default changes from `5` to `0` (invoke as soon as a message arrives). A queue that relied on the implicit
  5-second default to accumulate a batch must now pass `batchWindowInSeconds` explicitly.
- The event-doc collection list route (`GET {basePath}`, mounted by `defineEventDocRoutes`) now returns `QpqPagedData<EventDocSummary>`
  (`{ items, nextPageKey? }`) instead of a bare `EventDocSummary[]`, and accepts `?limit=`/`?nextPageKey=` query params. Any direct HTTP consumer of
  this route must read `.items` and page on `nextPageKey`.
- `askEventDocListFetch` (`quidproquo-features`) now returns `QpqPagedData<EventDocSummary>` instead of `EventDocSummary[]`, and takes a third
  `options?: { limit?, nextPageKey? }` argument. Callers that want the full collection should switch to the new `askEventDocListFetchAll`, which
  preserves the old all-in-one-array behavior by paging internally.
- The event-doc list frontend state module (`quidproquo-features`' `eventDoc/list`) moves from numbered pages to cursor-based paging:
  - `EventDocListState.page: number` is replaced by `pageIndex: number`, `cursors: Nullable<string>[]`, and `nextPageKey: Nullable<string>`.
  - `EventDocListEffect.SetItems` / `SetPage` are renamed to `PageLoaded` / `SetPageIndex`, with corresponding payload/effect type renames
    (`EventDocListSetItemsEffect` → `EventDocListPageLoadedEffect`, `EventDocListSetPageEffect` → `EventDocListSetPageIndexEffect`).
  - `askUIEventDocListSetItems` / `askUIEventDocListSetPage` and `askEventDocListSetPage` are removed; use `askUIEventDocListPageLoaded` and the new
    `askEventDocListNextPage` / `askEventDocListPreviousPage` (exposed on `sharedEventDocListApi`) instead of jumping to a numbered page.
  - `clampEventDocListPage` is removed with no replacement — paging validity is now driven by `nextPageKey`, not a clamped page number.

## 0.1.13

- `EventDocStoredEvent` in `quidproquo-features` gains a required `type: string` field (the collection type, denormalised onto every stored row).
  `eventDocEventToStoredEvent(modelId, event)` correspondingly becomes `eventDocEventToStoredEvent(modelId, type, event)`. Update any code
  constructing `EventDocStoredEvent` directly or calling `eventDocEventToStoredEvent`.
- The event-doc summary is no longer rederived synchronously on append. Appending an event now only writes the log; the summary row is rebuilt
  asynchronously by a `defineKeyValueStore` `onStream` handler on the events table. Code that reads a document's summary immediately after
  `askEventDocEventAppend` may briefly see stale data — re-read after a short delay, or fold the log directly, if you need the summary to reflect the
  just-appended event.
- Event-doc event ids move from a numeric counter to a sortable string id (UUIDv7). `EventDocEventMetadata.index: number` is renamed to
  `eventId: string`; `EventDocVersion.eventIndex: number` is renamed to `eventId: string`; `EventDocLink`'s `Exact` variant's `eventIndex: number` is
  renamed to `eventId: string`; `EventDocStoredEvent.sk` changes from `number` to `string`. Update any code reading/writing these fields, and compare
  with `<`/`<=` rather than arithmetic.
- `EventDocEventListOptions.afterIndex?: number` (used by `askEventDocEventList` in `quidproquo-features`) is renamed to `afterEventId?: string`. The
  `?afterIndex=` query param on the list-events route is renamed to `?afterEventId=` too; update callers on both ends.
- `askEventDocSoftDelete(id, updatedBy)` in `quidproquo-features` now requires a third `schemaVersion: number` argument:
  `askEventDocSoftDelete(id, updatedBy, schemaVersion)`. Soft delete is now recorded as a `DELETE` event rather than a direct write to `deletedAt`,
  and every event carries the caller's schema version.
- `askEventDocRestore(id, updatedBy, schemaVersion)` is added to `quidproquo-features` to undo a soft delete by appending a `RESTORE` event; there was
  previously no restore path since `deletedAt` had to be cleared by hand.
- `renumberWorkspaceEvents` is removed from `quidproquo-features`' `eventDoc/workspace/reducer` exports with no replacement. Committed workspace
  events now mint a real sortable id at commit time instead of being re-stamped with a provisional sequential index.
- `quidproquo-web-react`'s runtime is rewritten from a `jotai`-backed atom store to an internal refcounted `QpqStore`; the `jotai` dependency is
  dropped. Any app using `createQpqRuntimeDefinition`/`useQpqRuntime`/`createQpqRuntimeComputed`/`useQpqRuntimeComputed` must update as below, and
  wrap the app tree in a `QpqStoreProvider` (`<QpqStoreProvider store={createQpqStore()}>...</QpqStoreProvider>`) — runtimes throw if bound outside
  one.
- `createQpqRuntimeDefinition(api, initialState, reducer?)` is now
  `createQpqRuntimeDefinition({ uniqueName, api, initialState, reducer?, onInit?, getActionProcessors? })`: a single options object, with a new
  required `uniqueName` (namespaces the area in the store — federated modules that bind the same name share state) and optional `onInit` (a story run
  once on the area's first bind, replacing the `mainStory` argument previously passed to `useQpqRuntime`).
- `useQpqRuntime(definition, mainStory?, name?, getActionProcessors?)` is now `useQpqRuntime(definition, instanceName?, getActionProcessors?)`: the
  `mainStory` argument is removed (move that story to the definition's `onInit`); the remaining `name`/`getActionProcessors` params shift down a
  position.
- `createQpqRuntimeComputed(definition, compute)` now returns a `{ definition, compute }` object instead of a callable `(name?) => atom` function;
  code that invoked the returned value as a function must stop doing so (`useQpqRuntimeComputed` still takes the computed value directly).
- Runtime state is refcounted per area/instance and deleted immediately when its last consumer unmounts, instead of persisting for the page's lifetime
  like a jotai atom. Code relying on state surviving a full unmount/remount cycle must persist it elsewhere (e.g. the store, a parent-level binder).
- `quidproquo-web-react`'s deep import path `hooks/asmj/*` is removed; the same exports (`createQpqRuntimeDefinition`, `useQpqRuntime`,
  `QpqMappedApi`, `QpqRuntimeEffectCatcher`, etc.) are still available from the package root, now sourced from `runtime/`, `qpqContext/`, and
  `store/`.

## 0.1.12

- `GraphDatabaseNeo4jQPQConfigSetting` is removed from `quidproquo-neo4j` with no replacement. It was never used by the package
  (`defineGraphDatabaseNeo4j` doesn't return it); delete any import of it.
- `EventDocListConfig` (and `askUIEventDocListSetConfig`'s payload) requires a new `canTransfer: boolean` field. Existing callers must add it
  explicitly: `true` to show Export/Import on that list, `false` otherwise.
- `EventDocListItem` requires a new `type: string` field (the collection's event-doc type). Code constructing `EventDocListItem` values directly
  (outside `toEventDocListItem`) must supply it.
- `EventDocBundleApplyOptions` in `quidproquo-features` requires a new `importerUserId: string` field. Callers of
  `askEventDocBundleApply`/`askEventDocBundleApplyDoc` must pass the importing user's id; every imported event's `createdBy.userId` is rewritten to it
  (the original `userDisplayName` is kept).
- `askEventDocWriteForeignEvents(docId, events, fromIndex, logRewritten?)` in `quidproquo-features` is now
  `askEventDocWriteForeignEvents(docId, events, fromIndex, { importerUserId, logRewritten? })`. Pass the importing user's id in the new required
  options object instead of a trailing boolean.
- `ApiRequestActionProcessorOptions.getHeaders` in `quidproquo-actionprocessor-web` now returns `Nullable<Record<string, string>>` instead of
  `Record<string, string> | undefined`. A `getHeaders` callback that returned `undefined` for "no headers" must return `null`.
- `getStateMachineByName` in `quidproquo-xstate` now returns `Nullable<StateMachineQPQConfigSetting>` — `null` instead of `undefined` when no machine
  matches. Update any `=== undefined` checks to `null` (truthiness checks are unaffected).
- `askStateMachineSendEvent` in `quidproquo-xstate` now fails with `ErrorTypeEnum.BadRequest` when the machine has already reached a final state
  (previously it silently succeeded), and valid self/internal transitions that keep the same state value are now accepted instead of wrongly rejected
  as `BadRequest`.
- `StateMachineEvent` in `quidproquo-xstate` narrows its extra-field index signature from `any` to `unknown`. Guard/action stories reading payload
  fields off the event must narrow or cast before use.
- `storyLogger`, `storyLoggerFs`, `getS3Logger`, `getS3LoggerViaExtension`, and `moveLogsToPerminateStorage` are removed from
  `quidproquo-actionprocessor-awslambda`. Use `getLogger(qpqConfig)` (unchanged) to build a story logger; the lower-level helpers have no replacement.
- `viewerRequestEventHandler` is removed from `quidproquo-actionprocessor-awslambda`. Call `getCloudFrontRequestEvent_viewerRequest()` to get the
  handler instead.
- The `QpqWarmLambdaEvent` type (`{ qpqWarm: boolean }`) is removed from `quidproquo-actionprocessor-awslambda`; warm invokes arrive as SNS warmer
  records (use `isSnsWarmerRecord` to detect them). `QpqFunctionExecutionEvent<T>` is unchanged.
- `findMatchingCertificates` and `getDomainValidationOptions` (deep imports from `quidproquo-actionprocessor-awslambda`'s `logic/acm`) are removed
  with no replacement.
- `getDefaultAppName` in `quidproquo-deploy-rspack` now returns `Nullable<string>`: `null` instead of `undefined` when no app is found. Update any
  `=== undefined` checks to `null` (truthiness checks are unaffected).
- `getGuidProcessor` in `quidproquo-actionprocessor-js` is renamed to `getGuidActionProcessor`. Update imports; behavior is unchanged.

## 0.1.11

- `askSetMaintenanceMode` and the admin `POST /maintenance/set` route (built by the now-removed `defineAdminServiceMaintenanceRoute`) are removed from
  `quidproquo-features`. Maintenance mode is now an event-doc collection (`defineEventDoc`) mounted at `/maintenance`, with a full CRUD API and an
  update-log model, instead of a single begin/end toggle. There is no direct functional replacement for `askSetMaintenanceMode`; drive maintenance
  windows through the new `/maintenance` routes (or the admin dashboard's maintenance UI) instead.
- `WebSocketQueueMaintenanceLevel`, `WebSocketQueueServerEventPayloadMaintenance`, and `WebSocketQueueServerEventMessageMaintenance` are removed from
  `quidproquo-features`. The application WebSocket now broadcasts `MaintenanceServerEventMessage` (payload
  `{ maintenances: MaintenancePublicState[] }`, replacing the whole active set on every change) under the same
  `WebSocketQueueServerMessageEventType.Maintenance` event type, instead of a single `{ active, level, message }` toggle. Update any frontend
  listening for that event type to read the new list-based payload.
- `createEventDocWorkspace`'s returned shape changes in `quidproquo-features`: per-slot verbs move from `api.<slotKey>.<verb>` to
  `docs.<slotKey>.api.<verb>`, and the built-in `init`/`save`/`cancel`/`refresh` verbs move from `api.workspace.<verb>` to `api.<verb>` directly
  (`workspace` is no longer a reserved/nested key). Per-slot `selectors.view/liveEvents/slotState[<slotKey>]` move to
  `docs.<slotKey>.view/liveEvents/slotState`; `.selectors` now only exposes the cross-doc aggregates `isDirty`/`isLoading`/`isSaving`/`error`. Update
  call sites to the new `docs.<slotKey>` shape.
- `EventDocWorkspaceDefinition.selectors` (passing a pre-built `createEventDocWorkspaceSelectors` instance into `createEventDocWorkspace`) is removed;
  the workspace always builds its own selectors now. Drop the `selectors` field from any workspace definition.
- `createEventDocWorkspaceSlot(foldConfig, api)` is removed from `quidproquo-features`. Use
  `createEventDocDefinition({ schemaVersion, foldReducer, createInitialViewState, migrations?, coalesceEventTypes?, validate?, api })` for a saved doc
  (drop the old `kind` field), or add `saved: false` for a local/unsaved slot. A saved definition now auto-merges the generic
  `askEventDocSetCode`/`askEventDocSetName`/`askEventDocCreateDraft`/`askEventDocPublish` verbs into `api` — remove them from a hand-written api or
  `createEventDocDefinition` throws.

## 0.1.10

- `ApiActionType`, `ApiRequestActionRequester` (`askApiRequest`), and its request/response types move from `quidproquo-web` to `quidproquo-webserver`.
  Update imports from `quidproquo-web` to `quidproquo-webserver`. The action type string also changed from `@quidproquo-web/Api/Request` to
  `@quidproquo-webserver/Api/Request`; any code matching on the raw string must update too.
- `InitStateEffect`, `SetCodeEffect`, `SetNameEffect`, `CreateDraftEffect`, and `PublishEffect` are removed from `quidproquo-features`, replaced by
  `EventDocInitStateEffect`, `EventDocSetCodeEffect`, `EventDocSetNameEffect`, `EventDocCreateDraftEffect`, and `EventDocPublishEffect`. The new types
  carry the plain event data (e.g. `Effect<EventDocEffect.SetCode, EventDocSetCodeData>`) instead of data pre-wrapped in `EventDocEventPayload`;
  update any direct imports to the new names and unwrap accordingly.
- `askUIEventDocWorkspaceApplyEvent(slotKey, isPending, event)` in `quidproquo-features` drops the `isPending` argument
  (`askUIEventDocWorkspaceApplyEvent(slotKey, event)`); `EventDocWorkspaceApplyEventPayload` and `EventDocWorkspaceSlotBinding` correspondingly lose
  their `isPending` field. Every commit, including local slots like chrome, now lands in the slot's `pending` buffer instead of `history` (a local
  slot's pending simply never saves) — code reading a local slot's `state.history` directly must read `state.pending` instead.
- `EventDocWorkspaceState` in `quidproquo-features` gains a required `historyViews: Record<string, unknown>` field (the incrementally-folded history
  accumulator per slot, maintained by the reducer). Any hand-constructed `EventDocWorkspaceState` must add it, and
  `createInitialEventDocWorkspaceState`/`createEventDocWorkspaceReducer` now take the workspace's slot configs (`EventDocWorkspaceSlotsConfig`)
  instead of `string[]` slot keys / a precomputed coalesce-rules record, respectively — update any direct callers to pass the slots config.
- `selectEventDocWorkspaceIsDirty` and `selectEventDocWorkspaceIsSaving` are removed from `quidproquo-features`; use a workspace's own
  `selectors.isDirty`/`selectors.isSaving` instead. Both now count document slots only, so a local slot's pending (e.g. a chrome toggle) no longer
  marks the workspace dirty.
- `foldSlotHistory` is removed from `quidproquo-features`' `eventDoc/workspace/logic` exports. Read a slot's stored history fold via
  `getSlotHistoryView` (the raw, not-yet-latest-migrated accumulator) or a workspace's `selectors.view` (pending-folded and migrated to latest)
  instead.
- `EventDocWorkspaceSlotState.error`, a workspace's `selectors.error`, and `askUIEventDocWorkspaceSetError`'s `error` argument in
  `quidproquo-features` change from `Nullable<string>` to the typed `Nullable<EventDocWorkspaceSlotError>`
  (`{ operation: EventDocWorkspaceSlotOperation, error: QPQError }`). Code reading a slot/workspace error as a display string must instead read
  `error.error.errorText` (or branch on `error.operation`/`error.error.errorType`); `askUIEventDocWorkspaceSetError` callers must pass the typed shape
  instead of a string.
- `askUIEventDocWorkspaceClearError(slotKey)` is added to `quidproquo-features` as the way to clear a slot's error; passing `null` to
  `askUIEventDocWorkspaceSetError` no longer clears it.
- `EventDocWorkspaceState` in `quidproquo-features` gains a required `transient: Record<string, Record<string, EventDocEvent[]>>` field (per-slot,
  per-transientKey groups of never-saved events). Any hand-constructed `EventDocWorkspaceState` must add it; `createInitialEventDocWorkspaceState`
  seeds it automatically.
- `qpq check:circular` (`quidproquo-cli`) and the rspack circular-check plugin (`quidproquo-deploy-rspack`) now fail by default instead of only
  warning: found cycles exit the CLI with code 1 / push a compilation error instead of a warning. The old `--error` flag / `QPQ_CIRCULAR_DEPS_ERROR`
  env var are replaced by `--warn` / `QPQ_CIRCULAR_DEPS_WARN`, which downgrades cycles back to a non-failing report. Remove any CI step that relied on
  the command/build succeeding despite cycles, or pass `--warn` / set `QPQ_CIRCULAR_DEPS_WARN=1` temporarily while fixing them.

## 0.1.9

- The eventDoc render route (`GET {basePath}/:id/render`) in `quidproquo-features` now actually honors `renderMode=published`: it resolves the version
  effective as of `effectiveAt` (or now) and truncates the log to that version's slice, throwing `NotFound` if nothing is published, instead of always
  returning the full draft log regardless of `renderMode`. `EventDocRenderInput` also gains an optional `version?: EventDocVersion` field carrying the
  resolved version (undefined for draft renders) — a custom `eventRenderer` inline function that resolves its own links can read `version.publishedAt`
  instead of guessing a clock.
- `defineTenant` in `quidproquo-features` now requires a `myTenantsBasePath: string` field alongside `basePath`. The stock eventDoc CRUD
  (list/get/events/render/remove) now mounts at `{basePath}` instead of `{basePath}/docs`; the membership-gated routes (list mine / create /
  get-record / get-logo) move from `{basePath}` to `{myTenantsBasePath}` and `POST {basePath}` (stock create) is no longer mounted — creating a tenant
  is only reachable via `POST {myTenantsBasePath}`. Update route callers and add the new option.

## 0.1.8

- `AiStreamFinish.finishReason` and `AiStreamFinishStep.finishReason` in `quidproquo-core` narrow from `string` to the new `AiStreamFinishReasonEnum`
  (`stop`, `length`, `contentFilter`, `toolCalls`, `error`, `other`, `unknown`). Update any string comparisons (e.g. `finishReason === 'tool-calls'`)
  to use the enum member (`AiStreamFinishReasonEnum.toolCalls`); an unrecognized reason now maps to `unknown` instead of passing the raw string
  through.
- `defineTenant`'s `tenants` event-doc collection in `quidproquo-features` is now scope-resolved (`TENANT_SCOPE_RESOLVER_FN`) instead of unscoped.
  `POST {basePath}` / `GET {basePath}` and the generic `{basePath}/docs` CRUD now run within the request's scope (the caller's personal partition, or
  the active tenant named by the tenant header) instead of a single global namespace — a tenant doc is only reachable from the scope it was created
  in. Cross-scope listing of other memberships now reads the published `TenantRecord` registry instead of the doc store.
- `QpqCoreKeyValueStoreConstruct.authorizeActionsForRole`, `QpqCoreParameterConstruct.authorizeActionsForRole`,
  `QpqCoreSecretConstruct.authorizeActionsForRole`, and `QpqCoreStorageDriveConstruct.authorizeActionsForRole` in `quidproquo-deploy-awscdk` now take
  a leading `scope: Construct` argument. Pass the enclosing stack/construct (e.g. `this`) as the first argument at each call site.
- `TenantDocument`, `TenantRecord`, and `TenantSetBrandData` in `quidproquo-features` replace `logoUrl?: string` with `logo?: EventDocAssetRef`
  (`{ guid, filename, mimetype }`). Pass the uploaded asset ref when setting the tenant logo instead of a URL; resolve it to a URL at read time.
- `TenantDocument`, `TenantRecord`, and `TenantSetBrandData` in `quidproquo-features` narrow `brandColors` from `Record<string, string>` to the strict
  `TenantBrandColors` shape (`{ primary: string; secondary: string }`), and it's now optional (an unbranded tenant folds to `undefined` instead of
  `{}`). Pass both `primary` and `secondary` together when setting brand colors; arbitrary color keys are no longer accepted.
- `defineTenant` in `quidproquo-features` now requires an `owner: { module: string }` field. Declare it identically in every service that needs tenant
  support (not just the service that used to own it) — the registry (stores, publish sync, routes) only materializes on the owner's deploy; every
  other service gets just the scope resolver and a cross-module reference to the membership table.
- `defineTenantScopeResolver` is removed from `quidproquo-features`. Replace any standalone `defineTenantScopeResolver()` /
  `defineTenantScopeResolver(linksOwner)` call with `defineTenant({ ...options, owner })` — it now registers the scope resolver, connection-scope
  validator, and membership-table reference itself.
- `defineTenantStores()` in `quidproquo-features` no longer includes the `userTenantLinks` key-value store (it's now declared by `defineTenant`
  itself, shared across owner and non-owner services). If you called `defineTenantStores()` directly for the membership table, use `defineTenant`
  instead.
- The KVS scope delimiter changed from `::` to `@@QPQSCOPE@@` (`KVS_SCOPE_DELIMITER` in `quidproquo-core`), and the character reserved in scope
  segments changed from `:` to `@`. Scope segments containing `:` are now allowed; scope segments containing `@` are now rejected. Raw partition-key
  values containing `::` are now allowed (they no longer collide with the delimiter, e.g. qpq function-runtime correlation ids like `path::method`),
  but values containing `@@QPQSCOPE@@` are now rejected. Any scoped rows written under the old `tenant::key` composition are unreadable through the
  scoped translator until re-composed under the new delimiter.
- `askUserDirectoryAuthenticateUser(name, false, email)` in `quidproquo-core` now throws `UserDirectoryAuthenticateUserErrorTypeEnum.InvalidPassword`
  up front when the password is missing or empty, instead of sending `password: undefined` to the processor (which the dev server accepted, minting a
  token for a password-less login, and which AWS surfaced as an unmapped Cognito error). Pass a non-empty password for standard sign-ins.
- `askFileReadTextContents` and `askFileReadObjectJson` on a missing file now return their own action-typed `FileNotFound` error instead of
  `ErrorTypeEnum.NotFound` (node) or a `GenericError` wrapping `[NoSuchKey]` (AWS). `askFileReadObjectJson` on unparseable JSON now returns
  `InvalidJson` instead of `GenericError`. If you match on the old errorType strings, update to the new members.
- The dev server (`quidproquo-actionprocessor-node`) now rejects temporary secure-URL expirations over 7 days with `ExpirationTooLong`, matching the
  AWS processor and the documented cap. Previously it signed unbounded-lifetime URLs.
- `askUserDirectoryRequestEmailVerification` on AWS now resolves to the `AuthenticationDeliveryDetails` the core type always declared, instead of
  `undefined` (the Cognito processor was dropping the delivery details).
- `askUserDirectorySetAccessToken` on AWS now fails with a typed `ErrorTypeEnum.Unauthorized` for an undecodable/forged token instead of letting a raw
  `GenericError` (with the internal decode message) escape; the session is left untouched on failure.
- `getStoryNameFromQpqFunctionRuntime` in `quidproquo-core` now throws `InvalidQpqFunctionRuntimeError` when a string runtime has no
  `::<functionName>` suffix, instead of returning `undefined` (which became the literal "undefined" in deployed resource names). Only reachable from
  untyped/JS callers; TypeScript already rejected such strings.
- `getValidQpqIsoDateTime` in `quidproquo-core` now rejects shape-valid but impossible instants (e.g. `2024-02-30T...`, month 13, hour 25) by
  round-tripping through `Date` in addition to the regex.
- Story failures inside `qpqPromisify`/ExecuteStory now surface the nested action's original errorType (e.g. `NotFound`) instead of always
  `GenericError`, and the "Error in qpqPromisify: Error:" double prefix is gone. Non-returnErrors action failures throw the new exported
  `QpqPromisifyActionError` (readonly `code`, carries the structured QPQError).
- The `addDays/addMonths/addYears/addDayMonthYearToTDateIso` helpers in `quidproquo-core` now compute in UTC. Results change only on hosts running a
  non-UTC timezone across a DST boundary (previously nondeterministic per host; on Lambda/UTC nothing changes).
- `askMapParallelBatch` / `askFlatMapParallelBatch` now throw `InvalidBatchSizeError` for a batch size below 1 (or NaN) instead of looping forever.
  The callback's `index`/`srcArray` args are now relative to the original array, matching `askMap`.
- `askKeyValueStoreQuerySingle` now returns the first item collected across all pages; previously it returned the first item of the last page, so with
  `limit > 1` it could return the wrong item or a spurious `null`.
- `askKeyValueStoreUpdatePartialProperties` now throws `InvalidKvsPartialPropertyError` for values that cannot be stored (Dates, Maps, nested
  non-plain objects) instead of silently dropping them; `isValidKvsAdvancedDataType` correspondingly rejects non-plain objects. It also gained an
  optional trailing `options` param (tenant scope), as did `askKeyValueStoreScanAll`.
- Unscoped KVS access on string-pk stores now rejects primary-key values containing the reserved `::` delimiter (get/update/delete key, upsert item
  pk, query pk-condition values) with `InvalidScopeError` (`reservedDelimiter`), instead of silently reading or writing rows that belong to a tenant
  scope. Any pre-existing unscoped data whose pk contains `::` is now unreachable through the API (it was already hidden from unscoped scans).
- Scope segment `'.'` is now rejected by `validateScopeSegment` for both File and KVS actions (it previously resolved to the unscoped storage root on
  path-resolving backends).
- The dev-server KVS get/update/delete/upsert/query processors now resolve the store config up front like production DynamoDB, so an undeclared store
  fails with the typed StoreNotFound on every operation rather than only scoped ones.
- Inline function executions (`QpqRuntimeType.EXECUTE_STORY`, e.g. `askInlineFunctionExecute`) now inherit the caller's `functionGlobals`, merged
  under the callee's own registered globals. Previously an inline function only ever saw its own registered globals. If you relied on inline functions
  being isolated from the caller's globals, re-check for now-visible values.
- `quidproquo-core`'s test harness (`runStory`/`storyTesting`) no longer throws `TestSetupError` for an unmocked `ContextActionType.Read` action — it
  now resolves to the context identifier's `defaultValue`, matching production behavior. Tests asserting on that throw for an unmocked context read
  need to mock the value explicitly or expect the default instead.
- `quidproquo-webserver`'s websocket queue authenticate flow: a failed `askUserDirectorySetAccessToken` (or an invalid tenant/scope claim) now runs
  the full unauthenticate path (clearing `userId`/`accessToken`/`tenantId` on the connection record) instead of just sending an `Unauthenticated`
  reply while leaving the stored connection untouched. If you relied on the connection record retaining its previous identity/scope after a failed
  re-authenticate, it's now cleared.
- New `quidproquo-deploy-rspack` package added, an rspack-based build (`getRspackConfig`/`getAllRspackConfig`, `getRspackConfigForQpqRemote`,
  `getRspackBuildMode`/`RspackBuildMode`, `setupRspackQPQRuntime`) with the same API shape as `quidproquo-deploy-webpack`, for consumers who want
  rspack instead of webpack. `quidproquo-deploy-webpack` itself is unchanged and still targets webpack.
- `EventBusQPQConfigSetting` and `QueueQPQConfigSetting` in `quidproquo-core` now have a required `isFifo: boolean` field. If you construct these
  settings directly (rather than via `defineEventBus` / `defineQueue`), add `isFifo: false` to existing literals.
- `defineAdminSettings`, `defineAdminUserDirectory`, and `adminUserDirectoryResourceName` move from `quidproquo-webserver` to `quidproquo-features`.
  Same signatures — import from `quidproquo-features` instead, and add it as a dependency if you don't already have it.
- The websocket queue feature (`defineWebSocketQueue`, `defineStateDispatchOverWebsockets`, `websocketConnectionInfoContext`, the service-request
  action requesters, and all `WebSocketQueue*` types) and the admin log service (`defineAdminServiceAuthRoute`, `defineAdminServiceLogRoute`,
  `defineAdminServiceLogLogRoute` and their supporting logic) move from `quidproquo-webserver` to `quidproquo-features`. Same signatures — import from
  `quidproquo-features` instead, and add it as a dependency if you don't already have it.
- Bootstrap VPCs deployed via `quidproquo-deploy-awscdk` now get VPC flow logs to CloudWatch (`/qpq/vpc-flow-logs/{vpcName}`, 365-day retention) and
  free S3/DynamoDB gateway endpoints by default on next deploy. Opt out per-network with
  `defineAwsVirtualNetworkSettings(virtualNetworkName, { flowLogs: { disable: true }, disableS3GatewayEndpoint: true, disableDynamoDbGatewayEndpoint: true })`
  from `quidproquo-config-aws`. Same setting also exposes opt-in `interfaceEndpoints`, `natGateways`, and `maxAzs` overrides (`natGateways: 0` is
  rejected).
- `defineBootstrapBudget` and `defineBootstrapCloudTrail` from `quidproquo-config-aws` are renamed to `defineAccountBudget` and
  `defineAccountCloudTrail` (same signatures), and their resources are no longer deployed by the bootstrap stack — deploy them via a new dedicated
  account stack (`AccountQpqStack` from `quidproquo-deploy-awscdk`) using an account-only config (`defineApplication` +
  `defineAwsServiceAccountInfo` + `defineAccount*` settings, no module). `defineAccountSecurityServices` (GuardDuty/Security Hub, both opt-in) is new
  and deploys from the same account stack.
- Data stores deployed via `quidproquo-deploy-awscdk` (storage-drive S3 buckets, key-value-store DynamoDB tables, Cognito user pools, Neptune graph DB
  clusters) now default to `RETAIN` (Neptune: `SNAPSHOT`) instead of `DESTROY` on `cdk destroy`/replacement, and S3 buckets no longer
  `autoDeleteObjects` by default. If you rely on full teardown (e.g. ephemeral dev/test environments), declare
  `defineAwsDataStoreRemovalPolicy(AwsDataStoreRemovalPolicy.destroy)` from `quidproquo-config-aws` in that environment's config.
- `quidproquo-eslint-config`'s shared config now lints `.jsx`/`.tsx` files and enforces `eslint-plugin-react`, `eslint-plugin-jsx-a11y`, and
  `eslint-plugin-prettier` rules. Consumers now need `prettier` installed (peer dep) and may see new lint failures on JSX files and formatting-only
  diffs.
- `DateNowActionProcessor`/`DateNowActionRequester` in `quidproquo-core` now resolve to `QpqIsoDateTime` instead of `string`. If you implement
  `DateNowActionProcessor` yourself, return `getQpqIsoDateTimeFromDate(date)` instead of `date.toISOString()`.
- `AuthenticationInfo.expiresAt` in `quidproquo-core` is now typed `QpqIsoDateTime` instead of `string`. Still a plain ISO string at runtime;
  construct it with `getQpqIsoDateTimeFromDate` instead of a raw `.toISOString()`.
- `preformNetworkRequest` is removed from `quidproquo-web`. Import it from `quidproquo-webserver` instead (same signature).
- `generateUUID` is removed from `quidproquo-webserver`. Use `generateUuid` from `quidproquo-core` instead (same v4 UUID, note the lowercase `uuid`).
- `QpqLogger.log` in `quidproquo-core` now returns `void` instead of `Promise<void>` — it fires the write off in the background. If you awaited or
  chained on `logger.log(result)`, drop the `await`/`.then` and call `logger.waitToFinishWriting()` when you need to know writes have flushed.
- `QPQ_LOG_EXTENSION_PORT` is removed from `quidproquo-actionprocessor-awslambda`. The log-extension port is now hardcoded internally on both ends —
  delete any import of it.
- `askRespondToAuthChallenge(username, challenge, session, newPassword)` in `quidproquo-webserver` is now
  `askRespondToAuthChallenge(authChallenge: AnyAuthChallenge)`. Pass a single challenge object, e.g.
  `{ challenge: AuthenticateUserChallenge.NEW_PASSWORD_REQUIRED, username, session, newPassword }`.
- `UserDirectoryQPQConfigSetting` in `quidproquo-core` now has a required `mfa: UserDirectoryMfaSettings` field
  (`{ mode: UserDirectoryMfaMode; secondFactors?: UserDirectoryMfaSecondFactor[] }`). If you construct this setting directly (rather than via
  `defineUserDirectory`), add `mfa: { mode: UserDirectoryMfaMode.off }` to existing literals.
- `askFileExists` no longer returns `false` for every failure. It still returns `false` when the file genuinely does not exist (S3 404 / `ENOENT`),
  but a permission failure now raises a `FileExistsErrorTypeEnum.AccessDenied` error instead of silently returning `false`. If you relied on `false`
  meaning "missing or inaccessible", handle the error case.
- `AiStreamPart` in `quidproquo-core` now covers 23 variants (was 3: `text-delta`, `tool-call`, `tool-result`) and is discriminated by the new
  `AiStreamPartType` enum instead of raw string literals. Wire format (the `type` strings) is unchanged, but if you switch on `part.type` in TS,
  prefer `AiStreamPartType.TextDelta` etc. over string literals.
- Variants in `AiStreamPart` gained required fields: `AiStreamTextDelta` adds `id: string`; `AiStreamToolCall` adds `toolCallId: string`;
  `AiStreamToolResult` adds `toolCallId: string` and `input: unknown`. If you construct these parts yourself (rather than only consuming them from the
  stream), supply the new fields.
- `InfQpqWebserverServiceDomainsConstruct`, `ServiceDomainConstruct`, `QpqWebserverDomainConstruct`, and `getEnvironmentDomainName` are removed from
  `quidproquo-deploy-awscdk`. Service stacks no longer create their own hosted zones — declare the apex zone in your bootstrap stack and let services
  resolve it via SSM. If you used these constructs directly in custom stacks, delete the call sites.
- `StorageDriveQPQConfigSetting` and `KeyValueStoreQPQConfigSetting` in `quidproquo-core` now have a required `encryption: boolean` field. If you
  construct these settings directly (rather than via `defineStorageDrive` / `defineKeyValueStore`), add `encryption: false` to existing literals.
- `defineEnvironmentSettings` now takes a single `settingsByEnvironment: Record<string, QPQConfig>` map instead of `(environment, settings)`. Use
  `'*'` as a catch-all key for settings that apply to any environment. All call sites using the old two-arg form must be updated.
- `defineLogs(rootDomain, services, advancedSettings?)` is removed from `quidproquo-webserver`. Replace with
  `defineAdminSettings(logServiceName, rootDomain, advancedSettings?)` — the service list moves into `advancedSettings.services`.
- `defineExposeAdminAdvancedSettings(ownerModule, rootDomain)` is removed from `quidproquo-webserver`. Delete the call — every service that calls
  `defineAdminSettings` now gets these resources automatically.
- Lambda and Lambda@Edge functions deployed via `quidproquo-deploy-awscdk` now run on Node 22 (was Node 20). Verify your function code and
  dependencies are Node 22 compatible before redeploying.
- `resolveFilePath(config, serviceName, drive, filepath)` in `quidproquo-actionprocessor-node` is now
  `resolveFilePath(config, qpqConfig, drive, filepath)` — pass the full `QPQConfig` instead of a pre-resolved service name. Drives declared with
  `owner.module` are now read/written under the owner's folder; if you have existing local dev-server data for foreign-owned drives, move it from
  `<storagePath>/<callerService>/<drive>/` to `<storagePath>/<ownerModule>/<drive>/` before the next run.
- `QpqCoreKeyValueStoreConstruct.authorizeActionsForRole(role, kvsList)` in `quidproquo-deploy-awscdk` is now
  `authorizeActionsForRole(role, qpqConfig, ownedKvsList)`. If you build your own stacks with this construct, pass the `QPQConfig` as the second arg.
- Dev-server SQLite tables for key-value stores declared with `owner.module` are now stored under the owner's service prefix. If you have existing
  local data for foreign-owned KVSs, rename tables from `qpq_kvs_<callerService>_<name>` to `qpq_kvs_<ownerModule>_<name>`.
- `defineUserDirectory(name, options?)` in `quidproquo-core` now defaults `selfSignUpEnabled` to `false` (was effectively always `true` — the previous
  default couldn't be overridden due to a bug). If you rely on self-serve user signup, pass `selfSignUpEnabled: true` explicitly.
- `decodeJWT<T>(token)` in `quidproquo-webserver` is renamed to `unsafeDecodeJWTPayload<T>(token)`. Same arguments and behavior — it base64-decodes
  the payload without verifying the signature, so it must never be used for authorization. Update call sites.
- OAuth2 / federated-provider support is removed. `defineUserDirectory` no longer accepts `options.oAuth`, and the exported types
  `AuthDirectoryOAuth`, `AuthDirectoryFederatedProviderType`, `AuthDirectoryFacebookFederatedProvider`, `AuthDirectoryGoogleFederatedProvider`, and
  `AnyAuthDirectoryFederatedProvider` are removed from `quidproquo-core`. Deployed user pools no longer provision Facebook/Google identity providers.
  If you need federated login, configure the providers directly on the pool yourself.
- `exchangeOauth2TokenForAccessToken(code, authDomain)` is removed from `quidproquo-web` (and `quidproquo-web/auth` is no longer exported). If you
  were using it, implement the OAuth2 code-for-token exchange against your user pool's `/oauth2/token` endpoint in your client code.
- Lambda log groups deployed via `quidproquo-deploy-awscdk` now retain logs for 1 year instead of 1 week. Expect CloudWatch Logs storage costs to rise
  in proportion to your log volume on next deploy.
- Lambda functions deployed via `quidproquo-deploy-awscdk` now have X-Ray tracing set to `ACTIVE` by default (was `DISABLED`). X-Ray ingestion charges
  will apply on next deploy. To opt out, pass `disableTracing: true` to `defineAwsServiceAccountInfo`.
- API Gateway REST APIs deployed via `quidproquo-deploy-awscdk` now publish access logs to a new CloudWatch log group (1-year retention), enable
  CloudWatch metrics, and opt into the account-level CloudWatch Logs role (`cloudWatchRole: true`). Expect new CloudWatch ingestion/storage costs; if
  your account already has the API Gateway CloudWatch role configured, watch for a conflict on first deploy.
- `AiMessage` in `quidproquo-core` is now a role-discriminated union (`'user' | 'assistant' | 'tool'`) and `content` may be `string | AiMessagePart[]`
  instead of just `string`. Existing `{ role: 'user' \| 'assistant', content: 'string' }` literals continue to work, but exhaustive
  `switch (message.role)` blocks must add a `'tool'` case, and any code that assumed `content` is always a string needs to handle the array form. New
  part types `AiTextPart`, `AiFilePart`, `AiToolCallPart`, `AiReasoningPart`, `AiToolResultPart` are exported.
- `getDomainCertificateArnSsmParameterName(region)` in `quidproquo-config-aws` is now `getDomainCertificateArnSsmParameterName(region, rootDomain)`,
  and the param path changed from `/qpq/domain/certificate-arn/<region>` to `/qpq/domain/certificate-arn/<region>/<sanitized-rootDomain>`. Pass the
  same un-prefixed apex you pass to the matching `defineDomainCertificate`. Existing certs re-deploy to the new path; delete the old region-only
  params afterward.
- `lookupDomainCertificate(scope, certRegion, idSuffix)` in `quidproquo-deploy-awscdk` is now
  `lookupDomainCertificate(scope, certRegion, rootDomain, idSuffix)`. If you call it from custom stacks, pass the cert's root domain as the third arg.
- `QpqFunctionRuntimeAbsolutePath` (type) and `isQpqFunctionRuntimeAbsolutePath` (guard) in `quidproquo-core` are renamed to
  `QpqFunctionRuntimeAdvanced` and `isQpqFunctionRuntimeAdvanced`. Same shape and behavior — update any imports/usages.
- `quidproquo-actionprocessor-node` no longer re-exports the shared core/webserver processors (`getCustomActionActionProcessor`,
  `getDnsActionProcessor`, `getNetworkActionProcessor`, `getConfigGetGlobalActionProcessor`, etc.) — these now live in
  `quidproquo-actionprocessor-js`. Import them from `quidproquo-actionprocessor-js` instead. The composed `getCoreActionProcessor` /
  `getWebserverActionProcessor` exported from `-node` are unchanged.
- `askOverrideActions` override handlers in `quidproquo-core` no longer have their return value auto-wrapped for `returnErrors`. A handler that
  returns its own value must now shape it with `getSuccessfulEitherActionResultIfRequired(value, action.returnErrors)`; handlers that relay an action
  with `return yield action` need no change (and no longer double-wrap under `askCatch`).
- `enableMonthlyRollingBackups?: boolean` on `defineKeyValueStore` (and the required `enableMonthlyRollingBackups` on `KeyValueStoreQPQConfigSetting`)
  in `quidproquo-core` is replaced by `disablePointInTimeRecovery?: boolean`. DynamoDB point-in-time recovery (35-day continuous backups) is now **on
  by default**; set `disablePointInTimeRecovery: true` per table to opt out. Rename any `enableMonthlyRollingBackups: true` to dropping the field
  (PITR is already on); if you construct `KeyValueStoreQPQConfigSetting` directly, supply `disablePointInTimeRecovery: false`.
- The expense-extraction feature is removed. `askExtractExpense`, `ExtractActionType`, `ExtractExpenseErrorTypeEnum`, and the rest of
  `quidproquo-webserver/src/actions/extract` no longer exist. If you used them, implement AWS Textract expense analysis directly in your own action
  processor.
- Dev-server auth no longer synthesizes a single fake user for every login/lookup — logins now persist to
  `<runtimePath>/users/<serviceName>/<directoryName>.json` and userIds are scoped per user directory instead of just the email. Existing dev-server
  sessions/JWTs minted before this change will resolve to different userIds; log in again after upgrading.
- `askKeyValueStoreUpsert` conditional-write conflicts (`ifNotExists`) now raise `KeyValueStoreUpsertErrorTypeEnum.Conflict` instead of
  `ErrorTypeEnum.Conflict`. If you catch on the error type, switch to the namespaced enum value.
- `AiFilePart` in `quidproquo-core` is now a union of `AiFileUrlPart` (`{ type: 'file', url, mediaType, filename? }`) and `AiFileDrivePart`
  (`{ type: 'file', drive, filepath, mediaType, filename? }`). Existing `url`-based literals still work, but code that narrows only on
  `part.type === 'file'` and then reads `part.url` must also check `'url' in part` (or `'drive' in part`) to satisfy the new union.
- `toSdkMessages(messages)` in `quidproquo-actionprocessor-awslambda` is now `toSdkMessages(messages, resolveDriveFile)` and returns
  `Promise<ModelMessage[]>` instead of `ModelMessage[]`. Pass a `(drive, filepath) => Promise<QPQBinaryData>` resolver and `await` the call.
- `makeEventDocAiMessageFromText(role, text)` in `quidproquo-features` is removed. Use `makeEventDocAiUserMessage(text, attachments?)` instead — it
  always builds a `'user'` message; there is no replacement for building assistant-role messages from text.
- `chatMessagesToAiMessages(messages)` in `quidproquo-features` is now `chatMessagesToAiMessages(messages, docStorageDrive, docId)`. Pass the chat's
  storage drive name and doc id so file-attachment segments can be resolved to drive-referenced `AiFilePart`s.
- `defineAdminSettings(logServiceName, rootDomain, advancedSettings?)`, `defineAdminUserDirectory(options?)`, `adminUserDirectoryResourceName`, and
  the `QPQConfigAdvancedLogSettings` type have MOVED from `quidproquo-webserver` to `quidproquo-features` (the webserver exports are removed). Same
  signatures — update the import package. `defineAdminSettings` additionally provisions the admin session event-doc stores and `/v1/admin/session`
  routes that `quidproquo-web-admin` now requires at login (it creates a session doc and appends an audit event log to it), so redeploy the log
  service before shipping the new admin UI.
- `QpqExecutionTraceStep.locals` in `quidproquo-core` is now `Record<string, QpqExecutionTraceValue>` instead of `Record<string, string>`. Read
  `locals[name].preview` for the old display string; `locals[name].json` is a new optional deep-serialized value for expandable inspection.
- `qpq go:dev` now boots the API dev server and every views dev server together (was API only). Use the new `qpq go:dev:api` for the old API-only
  behavior.
- `askKeyValueStore*` actions now raise the action's own typed `StoreNotFound` member (e.g. `KeyValueStoreGetErrorTypeEnum.StoreNotFound`) when the
  store name is not declared in the qpq config. Previously this surfaced inconsistently: `ErrorTypeEnum.NotFound` from Get/Upsert/Query on AWS, a raw
  `'ResourceNotFound'` on the dev server, and a crash from Delete/Update. If you match on those old error types for a missing store, switch to the
  namespaced enum member.
- Tenant-aware storage scopes in `quidproquo-features` are now typed strings (`TENANT#<id>` / `PERSONAL#<userId>`) instead of a raw tenant id or
  `null`. `askActiveTenantRead`/`askActiveTenantReadOrThrow`/`activeTenantContext` now carry this typed value; use the new
  `askTenantReadActiveTenantId` wherever you need the bare tenant id rather than a partition.
- `askTenantResolveOptionalActiveTenant` is removed from `quidproquo-features`. Replace with `askTenantResolveRequestScope`, which always resolves to
  a typed scope (never `null`) and now throws `Unauthorized` for an unauthenticated caller instead of falling through unscoped.
- Tenant-scoped routes and collections (`askTenantProvideRequestScope`, `createTenantedRouteDefinition`, `askTenantScopeResolver`, the eventDoc
  `scopeResolver` hook) no longer run unscoped when no tenant header is sent — they now run under the caller's own `PERSONAL#<userId>` scope, and
  require an authenticated caller.
- `connectionScopeValidator` on `defineWebSocketQueue`/`defineTenantedWebSocketQueue` (`quidproquo-features`) is renamed to `connectionScopeResolver`
  and its contract changed: instead of an inline function returning `boolean`, it now runs on every Authenticate (claim or not) and must return the
  effective scope string to store (or throw to reject). `getWebSocketQueueGlobalConfigKeyForConnectionScopeValidator` is renamed to
  `getWebSocketQueueGlobalConfigKeyForConnectionScopeResolver`.
- `TENANT_CONNECTION_SCOPE_VALIDATOR_FN` / `askTenantConnectionScopeValidator` in `quidproquo-features` are renamed to
  `TENANT_CONNECTION_SCOPE_RESOLVER_FN` / `askTenantConnectionScopeResolver`.
