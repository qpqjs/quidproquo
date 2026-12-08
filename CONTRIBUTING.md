# Contributing to quidproquo

Thanks for taking the time to help. This page covers how to report a problem, how to get the code running, and what a pull request needs before it can be merged.

Everyone taking part is expected to follow the [code of conduct](https://github.com/qpqjs/quidproquo/blob/main/CODE_OF_CONDUCT.md).

## Reporting a problem or asking for a feature

Open an [issue](https://github.com/qpqjs/quidproquo/issues/new/choose) and pick the form that fits. A bug report is most useful when it has the package and version, what you expected, what happened, and the smallest example that shows it.

New issues get a first read from an automated triage step. It labels the issue and, for a confirmed bug or a feature that fits, writes a plan and replies on the issue. A maintainer makes the call on what gets built.

Do not open an issue for a security problem. Follow the [security policy](https://github.com/qpqjs/quidproquo/blob/main/SECURITY.md) so it can be fixed before it is public.

## Getting the code running

You need the Node version in [`.nvmrc`](https://github.com/qpqjs/quidproquo/blob/main/.nvmrc) and npm. The repo is an npm workspace, so everything installs from the root.

```bash
git clone https://github.com/qpqjs/quidproquo.git
cd quidproquo
npm install
npm run build
npm run test
```

Target one package with `-w`, for example `npm run test -w @qpqjs/core`. Tests alias sibling packages to their source, so you do not need to build before running them.

## Making a change

1. Fork the repo and make a branch from `main`.
2. Read [`docs/code-standards.md`](https://github.com/qpqjs/quidproquo/blob/main/docs/code-standards.md). It holds the conventions for stories, action processors, comments, file layout and tests. Reviews cite its rule ids.
3. Make the change, with tests beside the code they cover. [`TESTING.md`](https://github.com/qpqjs/quidproquo/blob/main/TESTING.md) explains the test helpers.
4. If someone using the packages would notice the change (a new feature, a fix, or anything that breaks existing behaviour or an existing API), add a file for it in [`changes/next/`](https://github.com/qpqjs/quidproquo/tree/main/changes) saying what changed and what someone upgrading has to do. [`changes/README.md`](https://github.com/qpqjs/quidproquo/blob/main/changes/README.md) explains the fields, and `npm run check:changes` checks the file.
5. Run the full check before you push:

   ```bash
   npm run validate
   ```

   It runs lint, the build, the tests and a typecheck of the test suite. The same checks run on every pull request.

## Opening a pull request

- Keep it to one change. Two unrelated fixes are easier to review as two pull requests.
- Say what the change does and why, and link the issue it closes.
- Keep the framework general. quidproquo is used by many applications, so a feature is described and named for what it does, not for the application that first needed it.
- Leave version numbers and `changes/changes.json` alone. The release workflow writes both.

A maintainer will review it. Small, focused pull requests with passing checks get looked at fastest.

## Releases

Every package is released together under one version number, by the maintainers. On 0.x a breaking change is a minor bump and everything else is a patch.

## License

By contributing you agree that your contribution is licensed under the [MIT License](https://github.com/qpqjs/quidproquo/blob/main/LICENSE), the same as the rest of the project.
