# @qpqjs/tsconfig

The shared TypeScript configuration used by every package in the [quidproquo](https://github.com/qpqjs/quidproquo) monorepo.

<p align="center">
  <img src="https://raw.githubusercontent.com/qpqjs/quidproquo/main/assets/v1-banner.png" alt="Version 1.0 is planned for the first quarter of 2027. quidproquo is pre-1.0 and is running in production internally while the API is finalised and hardened. Function names, capabilities and security have all been revisited. Today's packages are previews: expect APIs to move, and pin your versions." width="840">
</p>

It exists so the framework packages compile the same way, and so an app can start from settings that are known to work with qpq's generator-heavy code and dual CommonJS and ESM builds.

```bash
npm install --save-dev @qpqjs/tsconfig
```

```json
{
  "extends": "@qpqjs/tsconfig/tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./lib"
  },
  "include": ["src"]
}
```

Packages that ship both module formats extend `tsconfig.commonjs.json` and `tsconfig.esm.json` instead, one per output. Those two set `module` and, relative to the extending package, `outDir` (`lib/commonjs` or `lib/esm`), `include` (`src`) and the `exclude` list that keeps tests, `__fixtures__` and `testing` folders out of the build, so a package file is usually just the `extends` line. A package that needs more excluded restates the whole list, because `exclude` replaces rather than merges.

An app scaffolded with `create-qpq-app` is already set up this way, so there is nothing to configure.

## Status

Pre-1.0 and under active development. Settings change between releases.

## Documentation

[docs.quidproquojs.com](https://docs.quidproquojs.com)

## License

MIT. See [LICENSE](https://github.com/qpqjs/quidproquo/blob/main/LICENSE).
