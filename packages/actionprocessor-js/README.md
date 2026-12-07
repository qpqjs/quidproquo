# @qpqjs/actionprocessor-js

The platform-free half of the [quidproquo](https://github.com/qpqjs/quidproquo) runtime.

<p align="center">
  <img src="https://raw.githubusercontent.com/qpqjs/quidproquo/main/assets/v1-banner.png" alt="Version 1.0 is planned for the first quarter of 2027. quidproquo is pre-1.0 and is running in production internally while the API is finalised and hardened. Function names, capabilities and security have all been revisited. Today's packages are previews: expect APIs to move, and pin your versions." width="840">
</p>

A qpq story yields actions, and a **processor** is the function that actually carries one out. The processors in this package need nothing but a JavaScript engine, so they are shared by every other runtime: Node, the browser, and AWS Lambda all start from this set and add their own on top.

You do not usually install this yourself. It arrives as a dependency of `@qpqjs/actionprocessor-node`, `-web`, or `-awslambda`.

## What it implements

`config`, `context`, `date`, `error`, `guid`, `log`, `math`, `metric`, `network`, `platform`, `system`, and custom actions, plus the dns processors from the web server layer.

These are the actions with no meaningful platform difference. `askDateNow` reads the same clock everywhere, `askGuidNew` generates the same kind of id, and `askNetworkRequest` uses `fetch`. Anything that does differ (storage, queues, user directories) is left to the platform packages.

## Why it is separate

Splitting the platform-free processors out means a new runtime only has to implement what is genuinely new about it, and it keeps the shared behaviour in one place so Lambda and the dev server cannot drift apart on things like error shapes or logging.

## Status

Pre-1.0. The whole `@qpqjs/*` family releases in lockstep, so versions that share a number were built and tested together. Expect APIs to move between releases, and pin your versions.

## Documentation

[docs.quidproquojs.com](https://docs.quidproquojs.com)

## License

MIT. See [LICENSE](https://github.com/qpqjs/quidproquo/blob/main/LICENSE).
