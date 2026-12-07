# @qpqjs/web

Browser-side building blocks for [quidproquo](https://github.com/qpqjs/quidproquo), with no UI framework attached.

<p align="center">
  <img src="https://raw.githubusercontent.com/qpqjs/quidproquo/main/assets/v1-banner.png" alt="Version 1.0 is planned for the first quarter of 2027. quidproquo is pre-1.0 and is running in production internally while the API is finalised and hardened. Function names, capabilities and security have all been revisited. Today's packages are previews: expect APIs to move, and pin your versions." width="840">
</p>

If you are writing a React app, install [`@qpqjs/web-react`](https://www.npmjs.com/package/@qpqjs/web-react) instead. It depends on this package and adds the hooks, state store, and providers.

```bash
npm install @qpqjs/web
```

## What is in here

- **Web actions**: reading and writing query parameters, and window access, expressed as qpq actions so a story can use them
- **`WebsocketService`**: a managed websocket connection with reconnect handling
- **Federation helpers**: forcing a federated remote to reload, which is what makes a deploy visible to an already-open tab
- **Small utilities** shared across qpq frontends, such as `timeAgo` and `uniqueBy`

## Why the actions

Query parameters and window state are side effects like any other. Going through an action keeps the story that uses them testable and lets the same logic run server-side, where a processor answers with something else.

## Status

Pre-1.0. The whole `@qpqjs/*` family releases in lockstep, so versions that share a number were built and tested together. Expect APIs to move between releases, and pin your versions.

## Documentation

[docs.quidproquojs.com](https://docs.quidproquojs.com)

## License

MIT. See [LICENSE](https://github.com/qpqjs/quidproquo/blob/main/LICENSE).
