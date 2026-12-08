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
  "title": "Queues retry a failed message five times by default",
  "impact": "api",
  "packages": ["@qpqjs/core"],
  "description": "`defineQueue` now defaults `maxTries` to 5. It was 1.",
  "upgradePath": "Make every queue handler safe to run more than once, or set `maxTries: 1` on the queue."
}
```

- `id`: a short kebab-case name. It is the file name in `next/`, it never changes once released and it is never reused.
- `title`: one line.
- `impact`: what the change means for an app on the previous release.
  - `none`: nothing breaks.
  - `api`: code that calls quidproquo has to change. Stored data is fine.
  - `data`: stored data or deployed resources change. The app has to be deployed on this version before it upgrades any further.
- `packages`: the published packages it touches.
- `description`: what changed, written for someone who uses the packages.
- `upgradePath`: what an app on the previous release has to do. Required when the impact is `api` or `data`; left out when there is nothing to do.
- `detect` (optional): how to tell whether an app is affected, usually a name to search its code for.
- `verify` (optional): how to know the upgrade is done. Without it, a passing type check is enough.
- `needsDecision` (optional): `true` when only the app's owner can choose what to do, for example which data to keep.

The text fields are markdown.

## Impact is judged against the last release

A change is compared with the last released version, never with the last commit. Something added since the last release and then reshaped is still just a new feature (`none`). Something broken and then put back exactly as it was has no file at all.

## Upgrading an app

An app made with `create-qpq-app` has a Claude Code skill, `/upgradeqpq`, that reads `changes.json` and takes the app forward one release at a time: install the release, apply its changes, run the app's checks, commit, and stop where a deploy or a decision is needed. `/upgradeqpq plan` lists what an upgrade would involve without changing anything. The skill is `quidproquojs.com/.claude/skills/upgradeqpq/SKILL.md` in this repo; copy it into an older app at the same `.claude/skills/upgradeqpq/` path.

## Checking

`npm run check:changes` checks every file against its schema, that each `next/` file is named after its id, that no id is used twice, that the packages named by an unreleased change exist, and that the released versions are in order. The same check runs in CI and in `npm test`.
