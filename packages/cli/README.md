# @qpqjs/cli

The `qpq` command line tool: build, dev, and deploy orchestration for [quidproquo](https://github.com/qpqjs/quidproquo) apps.

<p align="center">
  <img src="https://raw.githubusercontent.com/qpqjs/quidproquo/main/assets/v1-banner.png" alt="Version 1.0 is planned for the first quarter of 2027. quidproquo is pre-1.0 and is running in production internally while the API is finalised and hardened. Function names, capabilities and security have all been revisited. Today's packages are previews: expect APIs to move, and pin your versions." width="840">
</p>

An app scaffolded with `create-qpq-app` already depends on this and aliases the common commands in its npm scripts, so `npm run dev` and `npm run deploy` are the usual way in. Everything else you call as `qpq` directly.

```bash
npm install --save-dev @qpqjs/cli
npx qpq
```

Running `qpq` with no command opens an interactive menu. Every command also takes `--app` and `--deployment` (an entry in `apps/<app>/deploy.config.json`).

## Commands

**Local development**

| Command | Does |
| --- | --- |
| `qpq go:dev` | Runs the full local stack, api and web, in one process |
| `qpq go:dev:api` | Just the api dev server, with hot reload |
| `qpq go:dev:web` | Just the views microfrontend dev servers |
| `qpq migrate [app]` | Runs pending migrations against the local dev store once, then exits |

**Deploying**

| Command | Does |
| --- | --- |
| `qpq setup` | Prepares a cloud environment for its first deploy: checks every step (credentials, IAM, hosted zones, bucket names, CDK bootstrap, then the account, domain and bootstrap stacks with the GitHub OIDC provider and deploy role they create), shows what is already in place, and runs the ones you tick in order. Everything after that first time is `qpq go` or `qpq go:docker`. `--check` only reports, `--yes` runs everything, `--only <ids>` a subset |
| `qpq deploy:identity` | Prints what a pipeline needs to sign in to a deployment, worked out from its entry in `deploy.config.json`: on AWS the `account-id`, the `region` and the `deploy-role-arn` of the GitHub Actions deploy role. Reads nothing from the cloud and needs no credentials. `--github-output` also writes them as outputs of the GitHub Actions step running it, so the pipeline keeps no copy of its own |
| `qpq go [--services <s>] [--stacks <s>]` | Deploys services, and on a full deploy (`--services all --stacks all`) the domain and bootstrap stacks before them. Asks for anything not given as a flag, full screen with the command growing at the top, then prints the finished command (ready to paste into CI) and asks before running it. With every answer given as a flag it runs straight away |
| `qpq go:docker` | The same, but deploys in parallel via docker. `--build-only` and `--from-build` split it across machines (see below) |
| `qpq synth [service]` | Synthesises the configs to `dist/apps/<app>/infrastructure` without deploying |
| `qpq teardown` | Destroys the web, api, and inf stacks for selected services |
| `qpq clear-resources` | Empties selected buckets and tables. Data only, stacks are untouched |

`--services` is `all`, a comma-separated list, or one of `account`, `domain`, `bootstrap`. `--stacks` is `all`, `inf`, `api`, `web`, or `views` (default `all` when not asked). `--services all` with `--stacks all` or `api` also publishes federated backends. Positional arguments (`qpq go all all`) are refused.

A full deploy (`--services all --stacks all`, or `[ all ]` then `all` at the prompts) deploys the app's domain stack, then its bootstrap stack, then every service, so a change to `bootstrap.qpq.ts` goes out with the next deploy and there is nothing to remember to run by hand. Naming the services, or picking one stack, deploys only what you picked. The account stack is never part of it: it is one per cloud account, not per app, and is only deployed with `qpq go --services account` (or by `qpq setup`).

**Splitting a docker deploy across machines**

`qpq go:docker` can stop after its build half and resume from the result on another machine, so a CI deploy of a multi-service app can run one job per service and phase while keeping the orders a single `go:docker --services all --stacks all` enforces: every inf stack lands before any api stack, and each api deploy is followed by its federated publish.

| Command | Does |
| --- | --- |
| `qpq go:docker --services <s> --stacks <s> --build-only` | Builds the app's workspace packages (other apps' are skipped unless this app depends on them), bundles the api, views and federated remote, synthesises the CDK assembly and writes a manifest. No docker needed. AWS credentials are, since `cdk synth` looks up hosted zones and VPCs |
| `qpq go:docker --services <s> --stacks <s> --from-build` | Deploys the chosen stack from that saved build without rebuilding. After `api` it also publishes the federated remote. All services with all stacks deploys the domain and bootstrap stacks first, from the same saved build. Needs docker and the same `--deployment`; the workspace does not need to be built |

The build prints the directories that make up each service's saved build: `dist/qpq/go-docker/<app>/<svc>` (the assembly and the manifest), plus `dist/apps/<app>/services/<svc>/views` and `dist/apps/<app>/services/<svc>/service-remote-published` when the service has them. Upload those as the job's artifact. A build made with `all` can deploy any stack. One made with a single stack can only deploy that stack, so a build for `inf` cannot deploy `api` and skip the publish.

The CI shape is a build matrix (`--services <svc> --stacks all --build-only`, one job per service, in parallel), then `--services <svc> --stacks inf --from-build` for every service, then `api` and `web`, then `views`, each job downloading its artifact first. The `qpq:predeploy` hook runs in the build half only. The saved build holds your bundled code and synthesised templates, never credentials; keep the artifact retention short all the same.

On AWS, `--max-concurrent-builds` caps how many bundles and synths run at once (default `auto`, the machine's core count; env `GO_DOCKER_BUILD_CONCURRENCY`) and `--max-concurrent-deploys` caps the deploy containers (default `unlimited`; env `GO_DOCKER_DEPLOY_CONCURRENCY`). Both are asked when not given, and printed in the finished command.

**Deploy batches.** A `--from-build` deploy of one stack type can be split by service into batches, one run (a CI matrix job) each, to keep how much runs at once on one machine down. `--batches <n>` sets how many and `--batch <k>` (1 to n) which one this run deploys. The services are sorted and dealt round robin, so every job works out the same groups by itself. Batches need one `--stacks` type, not `all`, so every inf stack can land before any api stack: run domain and bootstrap first (`--services domain`), then one matrix per stack type, for example `qpq go:docker --services all --stacks inf --from-build --batches 2 --batch ${{ matrix.batch }} --max-concurrent-deploys 4`, then the same for `api`, `web` and `views`. The containers get plain AWS key variables only; when `AWS_PROFILE` is set and no access key is, `go:docker` turns the profile (an SSO profile included) into keys first, so `AWS_PROFILE=dev npx qpq go:docker ...` works.

**Federated remotes**

| Command | Does |
| --- | --- |
| `qpq publish` | Build, upload, and deploy federated remotes |
| `qpq publish:build` | Build them locally |
| `qpq publish:upload` | Upload the built version directories. Nothing goes live |
| `qpq publish:deploy` | Flip the manifests to the uploaded versions |

Splitting upload from deploy is what makes a rollback a manifest change rather than a redeploy.

**Workspace**

| Command | Does |
| --- | --- |
| `qpq prep` | Regenerates `apps/<app>/tsconfig.federated.json` |
| `qpq script:new <dir>` | Writes a user-script template project: `src/main.ts` exporting functions, built into one `main.js` a service loads from a storage drive with `askUserScriptExecute` |
| `qpq script:build <dir> [--out <dir>] [--source-map]` | Bundles a user-script project into one file, `dist/main.js` (or `--out`), npm packages folded in, framework packages external, Node builtins refused. No source map unless `--source-map`, which embeds it in `main.js`; a `.map` file is never written. Needs no `npm install` in the project |
| `qpq script:builder-layer [--arch arm64\|x86_64]` | Installs rspack for the lambda architecture (default arm64, matching `defineJavascriptRuntime`'s default) into the builder layer directory owned by `@qpqjs/user-script`, so a service that registered `defineUserScriptBuilder` can build scripts on lambda. Run it from the app's `qpq:predeploy` hook; it loads no config, since that hook fires before the workspace is built |
| `qpq check:circular` | Scans workspace sources for circular imports. `--warn` to report without failing |
| `qpq hooks <name>` | Runs `qpq:<name>` in every app and package that defines it, dependency ordered and in parallel |

## User scripts

A user script is a small TypeScript project (`src/main.ts` exporting functions) that a service loads from a storage drive and calls by name with `askUserScriptExecute`. `qpq script:new` writes one and `qpq script:build` bundles it on your machine. To build on the platform instead, a service registers `defineUserScriptBuilder()` from `@qpqjs/user-script` and calls `askUserScriptBuild` with the source directory and the output file on a drive, or `askUserScriptBuildFromZip` with the project as one zip file; either writes exactly one file, at the path given, which is what `askUserScriptExecute` is then pointed at; on the dev server that just works, and on lambda the service also needs the rspack layer: pass `getUserScriptBuilderApiLayer()` in its api layers and have the app's `qpq:predeploy` hook run `qpq script:builder-layer` (with `--arch x86_64` if the app's lambdas are x86). Both sides use the one directory the package owns, so no path is configured anywhere.

## Platforms

The target platform comes from your app's `deploy.config.json`, so the same commands work whichever one an environment uses. AWS and docker are supported today.

## Status

Pre-1.0. The whole `@qpqjs/*` family releases in lockstep, so versions that share a number were built and tested together. Expect APIs to move between releases, and pin your versions.

## Documentation

[docs.quidproquojs.com](https://docs.quidproquojs.com)

## License

MIT. See [LICENSE](https://github.com/qpqjs/quidproquo/blob/main/LICENSE).
