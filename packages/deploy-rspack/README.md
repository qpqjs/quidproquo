# @qpqjs/deploy-rspack

Rspack build configuration for [quidproquo](https://github.com/qpqjs/quidproquo) services.

<p align="center">
  <img src="https://raw.githubusercontent.com/qpqjs/quidproquo/main/assets/v1-banner.png" alt="Version 1.0 is planned for the first quarter of 2027. quidproquo is pre-1.0 and is running in production internally while the API is finalised and hardened. Function names, capabilities and security have all been revisited. Today's packages are previews: expect APIs to move, and pin your versions." width="840">
</p>

It produces the bundles a qpq app deploys: the handler bundles that run on the platform, the `quidproquo-dynamic-loader` virtual module that lets a function resolve its business logic at runtime, and module federation remotes for frontends and dynamically loaded backend code.

```bash
npm install @qpqjs/deploy-rspack
```

`@rspack/core` is a peer dependency. You normally drive this through the [`qpq` CLI](https://www.npmjs.com/package/@qpqjs/cli) rather than calling it directly.

## What it handles

- **Externals**, worked out from the service config so platform-provided modules are not bundled
- **Loaders and plugins** for the qpq build, including the virtual dynamic loader module
- **Federation**, both host and remote sides, so a service can publish its logic and another can load it at runtime

## Status

Pre-1.0. The whole `@qpqjs/*` family releases in lockstep, so versions that share a number were built and tested together. Expect APIs to move between releases, and pin your versions.

## Documentation

[docs.quidproquojs.com](https://docs.quidproquojs.com)

## License

MIT. See [LICENSE](https://github.com/qpqjs/quidproquo/blob/main/LICENSE).
