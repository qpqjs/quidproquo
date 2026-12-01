---
title: defineMcpEventDocAiToolset
description: Offer every eventDoc AI's tools on the service's MCP server, each scoped to a document by id.
---

# defineMcpEventDocAiToolset

Adds a toolset to the service's [MCP server](./mcp-server.md) that exposes the tools of every [defineEventDocAi](./event-doc-ai.md) in the service. It also adds a `listDocs` tool so the client can find a document id from a name.

Each AI tool takes a `docId` argument and runs in that document's AI context, the same as it would inside the chat. The collection's own hooks (for example a tenant authoriser) still decide whether the caller may touch the document.

```typescript
import { defineMcpEventDocAiToolset, defineMcpServer } from '@qpqjs/features';

export default [
  defineMcpServer({ userDirectoryName: 'users' }),
  defineMcpEventDocAiToolset({ userDirectoryName: 'users' }),
];
```

## Signature

```typescript
function defineMcpEventDocAiToolset(options: McpEventDocAiToolsetOptions): QPQConfig;
```

## Parameters

| Property | Type | Default | Description |
| --- | --- | --- | --- |
| `userDirectoryName` | `string` | – (required) | The user directory the collections' hooks resolve the caller against. |
| `excludeTools` | `string[]` | `[]` | AI tool names not to offer, such as tools another toolset on the same server already offers. Excluded tools are neither listed nor runnable. |

## Notes

- The toolset finds collections and AIs through the registration settings that `defineEventDocRoutes` and `defineEventDocAi` add to config, so both must be in the same service.
- It tells the client to look up a document id with `listDocs` first, and to ask the user if more than one document matches the name.
- The tools every chat is given (`setChatName`, `grep`, `readPages`, `viewImage` and `readWholeFile`) are never offered, since there is no chat to name and there are no chat files to read. They are left out by name, so an AI's own tool under one of those names is left out too.
- When two AIs in the service have a tool with the same name, each is offered as `<type>_<name>` so neither is lost. Every other name is unchanged.
- An AI whose store is not a collection mounted with `defineEventDocRoutes` (one that only borrows the chat over a store of its own) is left out of `listDocs`, and its `docId` goes to its tools unchecked, for them to resolve as they do in the chat. When no AI in the service has a collection, there is no `listDocs`.
- To offer these tools from another service's MCP server, add [defineMcpToolsetExport](./mcp-server.md#toolsets-from-another-service) here and `defineMcpRemoteToolset` there.

## Related

- [defineMcpServer](./mcp-server.md)
- [defineEventDocAi](./event-doc-ai.md)
- [defineEventDocRoutes](./event-doc-routes.md)
