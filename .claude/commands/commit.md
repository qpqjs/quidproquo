---
description: Commit currently staged changes with a package-prefixed message
---

Commit the changes that are currently staged in git. Do **not** stage anything yourself — work only with what's already in the index.

**Never ask the user a question.** This command usually runs headless in a terminal step (`claude -p '/commit'`) with nobody there to answer, so a question is a hang, not a checkpoint. There is no case where you pause for confirmation, offer options, or ask whether to do part of the work now or later. Every judgement call below has a stated default — take it, do the whole job, and note what you decided in the final report. The only permitted early exit is "nothing is staged".

## Steps

1. Run `git diff --cached --name-only` to get the list of staged files. If nothing is staged, stop and tell the user there is nothing to commit.
2. Run `git diff --cached` to read the actual staged changes so the message reflects what was done, not just which files changed.
3. **Record the change** (see "The changes record" section below). Add, rewrite or remove files in `changes/next/` so that folder matches what the staged diff means for someone upgrading from the last release, run `npm run check:changes`, then stage the files you touched by name so they ride in this same commit.
4. **Check for fundamental changes that affect documentation** (see "Documentation updates" section below). If the staged diff adds or changes a documented action, config helper, or feature, create or update the relevant page(s) under `quidproquojs.com/docusaurus/docs/`, then `git add` those files by name so they ride in this same commit. Together with step 3, this is the **only** case in which this command is allowed to stage files beyond what was already staged by the user.
5. Determine the **prefix**:
   - For each staged file under `packages/<folder>/`, that folder is the package.
   - Collect the unique set of packages touched.
   - **Exactly one package** → prefix is its folder name, followed by `: `. Examples:
     - `packages/core` → `core: `
     - `packages/actionprocessor-node` → `actionprocessor-node: `
     - `packages/webserver` → `webserver: `
   - **Two or more packages**, or changes only in root/tooling files → **no prefix**.
6. Write a **short, lowercase-leaning, human-sounding** summary of the change (1 line, ideally under ~70 chars). Match the terse style of recent commits like `text support for network request`, `stream json types`, `added disableReservedConcurrency to aws config`.
7. Run the commit:
   ```
   git commit -m "<prefix><summary>"
   ```
   Use `-m` with a single line. No body, no trailers.
8. Run `git status` after to confirm the commit landed, then report the commit message you used. If you added, rewrote or removed a file in `changes/next/` (say which, the impact you gave it, and the tag you compared against) or touched any docs pages, mention those too (list the paths).

## The changes record

`changes/` holds what changed in every release and what an app on the previous release has to do to upgrade. It is the only record: the website shows it, the release reads it to decide the version bump and write the release notes, and it is followed step by step when an app is upgraded. `changes/README.md` describes the layout and every field. `breaking-changes.md` and `CHANGELOG.md` are no longer written to.

`changes/next/` is the next release: one JSON file for each change that is not released yet. Your job in this step is to leave that folder saying exactly what someone upgrading from the last release will meet.

### What gets a file

Anything a consumer of the packages would notice:

- Something new they can use: an exported action requester, `define*` helper, hook, type or option, or a new CLI command or flag.
- A fix to behaviour they could have seen.
- Any change to how an existing public thing looks or behaves, breaking or not.

"Exported" means a consumer can import it: reachable from the package's root `index.ts`, or from a subpath listed in its package.json `exports`. An `export` in an internal file that the package root never re-exports is not public.

Nothing else gets a file: an internal refactor, tests, comments, docs pages, lint or formatting, repo scripts and tooling, CI, and dependency bumps that change nothing a consumer can see. If the whole staged diff is that kind of change, skip this step and say so in the report.

### Judge against the last release, not the last commit

Consumers only ever install released versions, so the question is "what does this mean for someone upgrading from the last release", never "what changed since the previous commit". Something added and then reshaped between releases breaks nobody.

1. Find the last release: `git describe --tags --abbrev=0`. Tags are bare versions (`0.1.34`). If there is no tag, compare against `HEAD` instead and say so in your report.
2. For each consumer-visible change in the staged diff, check what it looked like at that tag, e.g. `git grep -n '<symbol>' <tag> -- <package>/src` or `git show <tag>:<path>`.
3. Look for a file in `changes/next/` that already covers it (read the file names, then `grep -l '<symbol>' changes/next/*.json`). A feature built over several commits is one file, not one per commit.
4. Then:
   - **No file yet:** add one.
   - **A file already covers it** (an earlier unreleased commit added or changed the same thing): rewrite that file so it describes the last release to now. Never add a second file for the same thing. The `id` and file name stay as they are unless the change has become something else entirely.
   - **Not at the tag, and reshaped by this commit:** it is still just a new feature. Rewrite its file to describe it as it is now; the impact stays `none`.
   - **The staged change puts it back exactly as it was at the tag:** delete its file (`git rm changes/next/<id>.json`). For someone upgrading, nothing changed.

Never touch `changes/changes.json`, the released list. The release moves the files from `next/` into it. The one exception is a released entry that is plainly wrong, which may be corrected in place. A correction only helps apps that have not reached that version yet: if apps may already have followed the wrong step, the repair is a new change in `changes/next/`, not an edit to history.

### Impact

Every file carries an `impact`. It decides the release's version bump, so a wrong one either blocks a release or ships a break as a patch.

- `none`: nothing breaks. New things, fixes, and changes in behaviour that need nothing from the app. Patch.
- `api`: code or config written against the last release has to change, and stored data is fine. Minor. This is:
  - An exported function's signature changed (args added/removed/reshaped, return type narrowed).
  - An exported type, interface, class, or enum had a required field added or a field removed/renamed.
  - An exported symbol was removed or renamed.
  - A `define*` config helper's shape changed in a way that existing config files won't compile against.
  - Runtime behavior of a public API changed in a way a caller depends on (e.g. default value flipped, silent failure became a throw).
- `data`: stored data or deployed resources change in a way an app has to plan for, so the app must be deployed on this version before it upgrades any further. Major (a minor while the version is still 0.x, which has no higher number to use). This is: existing stored data becomes unreadable, is dropped, or has to be converted or rebuilt; a deployed resource is replaced, renamed or deleted; or something has to be deployed or run before the next version can be.

When a change is both, it is `data`. When you cannot tell `none` from `api`, it is `api`.

### Writing the file

The file is `changes/next/<id>.json`:

```json
{
  "id": "queue-max-tries-default",
  "title": "Queues try a message five times by default",
  "impact": "api",
  "packages": ["@qpqjs/core"],
  "description": "`defineQueue`: `maxTries` now defaults to 5 (was 1). A handler on a queue that does not set it may now run up to 5 times for one message.",
  "upgradePath": "Make every queue handler safe to repeat, or pass `maxTries: 1` to keep the old behaviour.",
  "detect": "`defineQueue` called without `maxTries`."
}
```

- `id`: kebab-case, named for the thing that changed (`event-doc-ai-chat-file-handlers`), not for the commit. It is also the file name. Check it is not already used: `grep -rn '"id": "<id>"' changes/`.
- `title`: one line a person scanning a list of changes can understand.
- `packages`: the published packages whose public surface or behaviour changed, by their package name (`@qpqjs/core`), not every package the commit touched.
- `description`: what changed, for a **consumer** of the packages. State the old and new shape concretely (`foo(a, b)` is now `foo({ a, b })`). **Do not** mention internal mechanics (which helper the replacement delegates to under the hood, refactor reasons) unless a caller needs that detail.
- `upgradePath`: what an app on the last release has to do, written as steps someone could follow in a codebase they did not write. Name the exact calls, options and types to change and what to change them to. Say plainly when part of it is not a code change: a decision only the owner can make, something to deploy first, something to tell users. Required for `api` and `data`. For `none`, leave it out unless there is something worth knowing (a prompt cache that resets, a stack that needs one more deploy).
- `detect` (optional): how to tell whether an app is affected, usually the names to search its code for. Add it whenever a search would find the affected places.
- `verify` (optional): how to know the upgrade is done, when a passing type check is not enough. Say so when the type check will not catch it.
- `needsDecision` (optional): `true` when only the app's owner can choose what to do (which data to keep, whether a pipeline is ready).

Stay terse: no prose paragraphs where a sentence does. Text fields are markdown, so put code in backticks. The repo is public and the packages are general: never name an application or company that uses them.

Write the file the way the repo's formatter would, so nothing needs reformatting: two space indent, the fields in the order above, the `packages` array on one line, and a newline at the end of the file.

Then check it, and fix anything the check reports before committing:

```
npm run check:changes
```

If this run is not allowed to run that command, do not stop: read the file back against `changes/change.schema.json` yourself (every required field, an `upgradePath` on `api` and `data`, the file named after its `id`, real package names) and say in the report that the check did not run. CI and `npm test` run the same check.

## Documentation updates

The docs site lives at `quidproquojs.com/docusaurus/docs/`. It's a hand-written reference, one page per action requester or `define*` config helper, organized under `docs/actions/<layer>/<domain>/` and `docs/config/<layer>/<domain>.md` (`layer` is `core`, `webserver`, `features`, `xstate`, `neo4j`, or `config-aws`, matching the source package). The sidebar (`sidebars.ts`) autogenerates from this directory tree, so a new file in the right folder is all that's needed to appear in nav — no manual registration.

A staged change is **fundamental** (docs-worthy) when it does any of the following to something a consumer of a package would use:

- Adds a new exported action requester (an `ask*` generator in `packages/core/src/actions/**` or an equivalent in another package's action layer).
- Adds a new exported `define*` config helper, or a new option on an existing one.
- Changes an existing documented action's or config helper's signature, parameters, defaults, return shape, or error enum.
- Changes documented runtime behavior (anything already described in prose on an existing page).
- Adds a genuinely new concept significant enough that `core-concepts.md`, `architecture-overview.md`, or `use-cases.md` no longer accurately describe the system.

It is **not** docs-worthy when the change is an internal refactor, a processor-only fix that doesn't change the action's public contract, a test change, or a bug fix that doesn't change already-documented behavior.

When you find a docs-worthy change:

1. **Read the real, current source before writing anything** — the action requester's generator signature, its option/param types, the processor's error enum, any JSDoc. Do not infer parameter names, types, defaults, or error names from the diff alone if the full file makes it ambiguous — open the file. Never invent or guess content; if you can't verify something from the code, leave it out rather than assume.
2. Find the matching page by the naming convention: action pages are named after the kebab-case of the function (`askNetworkRequest` → `ask-network-request.md`) inside a kebab-case domain folder (`keyValueStore` → `key-value-store/`); config pages are named after the kebab-case of the setting (`defineAi` → `ai.md`).
3. **Page already exists** → update only the sections that actually changed (`## Signature`, `## Parameters`, `## Returns`, `## Errors`, `## Notes`), keeping the existing prose style and structure intact.
4. **No page exists yet** (brand-new action/config) → first read 2–3 sibling pages in the same directory to match tone and structure exactly, then create a new page with the same shape: frontmatter (`title`, `description`), an intro paragraph, an `## Signature` code block, `## Parameters` (and any nested option-object tables), `## Returns`, `## Errors` (only if the action can throw a mapped error), `## Notes` for anything non-obvious, and `## Related` linking sibling pages. If the domain folder itself is new, copy the shape of a sibling `_category_.json` into it.
5. Stage the new/changed doc files explicitly by name — same rule as the files in `changes/next/`, never a broad `add`.
6. Write the docs **now**, in this commit, however large the surface turns out to be. A big new feature meaning a dozen-plus pages is not a reason to defer, split the work, or check in first — the docs ride with the code that introduced them.
7. If it's genuinely unclear whether a change rises to "fundamental," default to documenting it. If the right page or section isn't obvious from the naming convention, pick the closest match by domain, follow the sibling pages' structure, and note the choice in your final report.

## Hard rules

- **Never** ask the user anything, and never stop half-done waiting for a decision. Assume nobody is watching the terminal. Make the call, do all of it, report what you decided.
- **Never** add a `Co-Authored-By` trailer.
- **Never** mention Claude, AI, "generated by", or any attribution of authorship to a tool. The message must look like the user wrote it themselves.
- **Never** use `-A`, `add .`, or otherwise stage files. The exceptions are the files you added, rewrote or removed in `changes/next/` (step 3) and docs pages under `quidproquojs.com/docusaurus/docs/` (step 4) — stage those explicitly by name, nothing else.
- **Never** write to `breaking-changes.md` or `CHANGELOG.md`. Changes are recorded in `changes/next/` only.
- **Never** use `--no-verify` or skip hooks. If a hook fails, fix the underlying issue or report it — do not bypass.
- If the staged diff spans multiple packages but is clearly one logical change (e.g. a new action added across core + processors), still drop the prefix — the 2+ packages rule wins.
- Keep the message a single line. No multi-line body unless the user explicitly asks.

## Examples

- Staged: only files under `packages/core/src/actions/network/` → `core: text support for network request`
- Staged: files under `packages/actionprocessor-node/` only → `actionprocessor-node: handle empty response body`
- Staged: files in `packages/core` and `packages/actionprocessor-aws` → `stream json types` (no prefix)
- Staged: only `package.json` and `package-lock.json` at the root → `bump: 0.0.624` (no package prefix)
