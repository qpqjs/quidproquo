# changes

What changed in each release of the quidproquo packages, and what an app on the previous release has to do to upgrade. It is kept as data so the same record can be shown on the website, checked at release time and followed step by step when upgrading an app. The readable view is at https://docs.quidproquojs.com/changelog.

## Files

- `changes.json`: every released version, newest first, each with its changes. This file only grows.
- `next/<id>.json`: one file for each change that is not released yet. Together they are what the next release will carry. At release they are moved into `changes.json` under the new version. Their impacts decide the smallest version bump the release may be: a patch when all are `none`, a minor when any is `api`, a major when any is `data` (a minor while the version is 0.x).
- `change.schema.json`: the shape of one change.
- `changes.schema.json`: the shape of `changes.json`.

Read the released list from `https://raw.githubusercontent.com/qpqjs/quidproquo/main/changes/changes.json`.

## One change

```json
{
  "id": "queue-max-tries-default",
  "title": "Queues try a message five times by default",
  "impact": "api",
  "packages": ["@qpqjs/core"],
  "description": "`defineQueue`: `maxTries` now defaults to 5 (was 1). A handler on a queue that does not set it may now run up to 5 times for one message.",
  "upgradePath": "1. Find every `defineQueue` call that does not set `maxTries`.\n2. Pass `maxTries: 1` to keep the old behaviour, unless its handlers are safe to repeat.",
  "detect": "`defineQueue(` with no `maxTries` in its options. The type check finds none of these.",
  "verify": "Every `defineQueue` call sets `maxTries` or has handlers that are safe to repeat. The type check does not catch this."
}
```

- `id`: a short kebab-case name. It is the file name in `next/`, it never changes once released and it is never reused.
- `title`: one line.
- `impact`: what the change means for an app on the previous release.
  - `none`: nothing breaks.
  - `api`: code that calls quidproquo has to change. Stored data is fine.
  - `data`: stored data or deployed resources change, so the app has to be deployed. `deploy` says how soon.
- `packages`: the published packages it touches.
- `description`: what changed, written for someone who uses the packages.
- `upgradePath`: what an app on the previous release has to do, as steps that can be followed in a codebase the reader did not write. Required when the impact is `api` or `data`; left out when there is nothing to do.
- `detect`: how to find every place in an app that is affected, usually the names to search its code for, and whether the type check finds them. Required for a new `api` or `data` change.
- `verify`: how to know the upgrade is done and right, and what a passing type check does not cover. Required for a new `api` or `data` change.
- `needsDecision` (optional): `true` when only the app's owner can choose what to do, for example which data to keep.
- `deploy` (`data` changes only, and required for a new one): when the app has to be deployed.
  - `before-next-release`: on this release, in every environment, before it upgrades any further.
  - `with-any-later-release`: the change needs a deploy, but it can go out with any later release, because nothing after it relies on it being deployed first. An app several releases behind can take a run of these and deploy once at the end.
  - A `data` change that leaves it out is treated as `before-next-release`.
- `requiresDeployed` (optional): the ids of earlier `data` changes that must be deployed, with their after-deploy steps finished, before this change's release is installed. A change that removes something an earlier change's upgrade relies on names that change here.

Some changes released before `detect` and `verify` were required do not have them.

The text fields are markdown.

## Writing a good one

A change is read long after it was written, by someone (often an AI agent upgrading an app) who has only that one entry and the app's code. So an `api` or `data` change says everything: the exact old and new names and shapes, numbered steps in order, the safe default when there is a choice, what is not a code change (something to deploy, run, wait for or tell users), what happens to existing data, and what to do in the places where the new way does not work as it stands. Long is fine. Leaving something out is the mistake. The full guide is in `.claude/commands/commit.md`, under "The changes record".

## Impact is judged against the last release

A change is compared with the last released version, never with the last commit. Something added since the last release and then reshaped is still just a new feature (`none`). Something broken and then put back exactly as it was has no file at all.

## Upgrading an app

An app made with `create-qpq-app` has a Claude Code skill, `/upgradeqpq`, that reads `changes.json` and takes the app forward one release at a time: install the release, apply its changes, run the app's checks, commit, and stop where a decision is needed or where the changes' `deploy` and `requiresDeployed` say a deploy cannot wait. `/upgradeqpq plan` lists what an upgrade would involve without changing anything. The skill is `quidproquojs.com/.claude/skills/upgradeqpq/SKILL.md` in this repo; copy it into an older app at the same `.claude/skills/upgradeqpq/` path.

## Checking

`npm run check:changes` checks every file against its schema, that each `next/` file is named after its id, that no id is used twice, that the packages named by an unreleased change exist, that an unreleased `api` or `data` change has a `detect` and a `verify`, that an unreleased `data` change has a `deploy`, that only a `data` change has one, that `requiresDeployed` names `data` changes that exist, and that the released versions are in order. The same check runs in CI and in `npm test`.
