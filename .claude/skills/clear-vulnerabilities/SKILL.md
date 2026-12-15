---
name: clear-vulnerabilities
description:
  "Get `npm audit` at the repo root to 0 with normal version upgrades only (no overrides), and move every other package to the newest version its
  current range allows. Tests are proven on the old versions first and again after each upgrade, then the work is committed, pushed and the pipeline
  watched until it is green. Runs from start to finish without asking questions, so it can be started from a GitHub workflow. Use when asked to clear
  vulnerabilities, fix npm audit, get audit to 0 or update the dependencies, or when /clear-vulnerabilities is invoked. Arguments are optional: a
  branch name ('/clear-vulnerabilities branch=deps-update'; default `vnext`), 'no-push' to stop after the local commits, 'audit-only' to skip the
  in-range updates of packages that have no advisory."
---

# /clear-vulnerabilities

Request: $ARGUMENTS

Brings the root install of this repo to `found 0 vulnerabilities` and every dependency to the newest version its range already allows, without
changing what any project that installs the `@qpqjs/*` packages has to do. Every upgrade sits on top of tests that pass on the old version and again
on the new one.

## Rules

- **Normal versions only.** Never add an `overrides` or `resolutions` entry, a patched copy, or `npm audit fix --force`. Overrides do not ship to
  projects that install our packages, so they only hide the problem here. An advisory that cannot be cleared with a normal version is left open and
  reported.
- **No major jumps.** Upgrades stay inside the major version (raising the bottom of a range is fine, `^2.6.0` to `^2.9.7`; an exact pin may move to a
  newer exact version in the same major). A fix that only exists in a new major version is reported, not done. Majors change what projects using
  quidproquo must do, so they are planned work.
- **Never** change `peerDependencies` or `engines`, move a package between `dependencies` and `devDependencies`, dismiss an alert, skip or loosen a
  test, or change what a test expects so a new version passes.
- **Remove an existing override only when it is proven unneeded**: with it removed, the audit stays at 0 and the full check (Step 5) passes. Say which
  were removed.
- **Product agnostic.** This repo is a public framework. No product or client names in tests, test data, commit messages or branch names.
- **No questions.** Everything is decided by the arguments and the rules here, so the skill can run headless. Anything that needs a person's decision
  goes in the report at the end; the run carries on with everything else.
- Follow the repo's `CLAUDE.md`, `TESTING.md` and `docs/code-standards.md` (Tests section) for every test written, and record the change in
  `changes/next/` (`changes/README.md`).

## Step 0: get ready

1. Pick the branch: `branch=<name>` from the arguments, else `vnext`. Never `main`.
   ```bash
   git fetch --prune origin
   git status -sb
   ```
   - Uncommitted changes: stop and report. Never stash or discard someone's work.
   - If the branch exists on `origin`, switch to it and fast forward. If it exists only locally and its content is already in `origin/main` (it was
     merged and deleted), or it does not exist at all, create it from `origin/main`: `git switch -C <branch> origin/main`. Before replacing a local
     branch that is not in `origin/main`, keep it as `<branch>-backup-<date>`.
   - If the branch is behind `origin/main`, merge `origin/main` in (never rebase).
2. Baseline, before changing anything:
   ```bash
   npm ci
   npm run build
   npm test
   npm run test:types
   npm audit
   ```
   If build, tests or types are red, stop and report: nothing can be proven on top of a red baseline. Keep the audit output; it is the work list.

## Step 1: make the work list

For every advisory, find the root cause package (`npm audit --json`: entries whose `via` holds an advisory object, not just package names) and every
copy of it (`npm ls <package>`, `npm explain <package>`). For each copy write down what brings it in, up to a package one of our `package.json` files
names, and which fix it needs, taking the first that works:

1. A newer version our ranges already allow (lock file only).
2. Raise the bottom of a range we declare, inside the major.
3. Upgrade the package that brings it in, inside its major, to a release that asks for the fixed version.
4. Otherwise (fix only in a new major, bundled copy such as `aws-cdk-lib`'s own `node_modules`, no fixed release, or the only route is an override):
   **not done**, report it with what a proper fix would take.

Check the release dates (`npm view <package> time --json`). A release only a few hours old is held back unless it is the only fix; daily publishers
such as the AWS SDK are normal.

## Step 2: tests first, on the old versions

For each package about to change, find how we use it (search `packages/*/src` and `scripts`, leaving out `node_modules`, `lib`, `dist`). Make sure a
test runs the **real** package the way our code does. For an indirect package, test our use of the package that brings it in.

- Our code calls it: write a test of our code, or a small round trip with the real library using our options (for example, build a module federation
  remote with our plugin options and load it back the way the lambda loader does).
- Only a tool runs it (eslint, vitest, tsc, rspack, CDK synth): the command that runs that tool on this repo is the cover. Name it in the report.

Run the new tests on the **old** versions and see them pass, run `npm run test:types`, and lint inside the package
(`npm run lint -w @qpqjs/<package>`; root level eslint is laxer than CI). Commit the tests on their own: `tests: <what they cover>`.

## Step 3: upgrade the advisory packages

Change the ranges or pins found in Step 1, then `npm install`. After every install:

- `npm audit` and `npm ls <package>`. Copies marked `invalid` or still old under `packages/<pkg>/node_modules/` are stale lock entries npm did not
  refresh. Delete those `packages/<pkg>/node_modules/...` entries from `package-lock.json` and that folder, then `npm install` again.
- Read the lock file diff. If an existing override stopped applying, or something old came back nested, throw the change away
  (`git checkout -- package-lock.json`) and use the next fix down.

Run the Step 2 tests again on the new versions.

## Step 4: everything else to the newest in-range version

Skip with `audit-only`.

- Run a plain `npm update` at the root. `npm update <names>` does **not** reach workspace dependencies and silently changes nothing.
- Build. A package whose `build` runs `clean` (`rimraf node_modules`) deletes anything npm nested under `packages/<pkg>/node_modules`, so a runtime
  dependency that got nested fails the build with "Cannot find module". Keep runtime dependencies hoisted.
- If a newer in-range version breaks the build or the type check because the framework's own types do not cover something new (for example new SDK
  stream part kinds), hold that package family back: copy its entries for every key matching it (top level and nested) from the lock file as it was
  before the update, then `npm ci` and `npm ls` to prove the lock file is consistent. Report it; adding the new types to the framework is its own
  change.
- The docs site (`quidproquojs.com`) has its own lock file. Never run `npm update` there: it undoes the site's existing overrides. Raise a range in
  its `package.json` and `npm install --ignore-scripts` instead. Remove a site dependency only if nothing imports it. After changing any range in
  `packages/*`, refresh the site lock with `npm install --package-lock-only --ignore-scripts --prefix quidproquojs.com`.

## Step 5: prove it all

```bash
npm ci
npm audit            # must say: found 0 vulnerabilities
npm run build
npm test
npm run test:types
npm run lint
npm run check:changes
```

All must pass. If one fails, find the upgrade that caused it and fix it properly or hold it back (Step 4). Also run `npm audit` in `quidproquojs.com`
and list what is left there.

## Step 6: commit, push, watch

- Write `changes/next/<id>.json` (impact `none` unless a published package's behaviour really changed).
- Search the change for product or client names. No AI credit lines in commits.
- Commit the upgrades separately from the tests: `deps: <what moved and why>`.
- Unless `no-push`: push the branch to `origin` (never `main`, never force). Only `deploy-site` runs on a push to a branch (the `test` workflow runs
  on pull requests), and it deploys the site to development. Watch it to the end:
  ```bash
  gh run list --branch <branch> --limit 3
  gh run watch <run-id> --exit-status
  ```
  If it fails, read the failed job's log, fix and push again. A known flaky test may be re-run once.

## Report

Short and plain:

- Root `npm audit` before and after.
- What was upgraded (package, old to new, why) and the tests added for it.
- Overrides removed, if any.
- What was held back or not done, and what a proper fix needs (a named upstream release, a framework type change, a major upgrade).
- What the site's audit still lists.
- The pipeline result, with the run link.
