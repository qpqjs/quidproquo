# Security policy

quidproquo is maintained by [Antero](https://antero.com.au). This page explains how to report a security problem in the framework or any of its packages (`quidproquo`, `create-qpq-app` and everything under `@qpqjs/*`).

## Reporting a vulnerability

Please do not open a public issue, pull request or discussion for a security problem. A public report tells everyone about the problem before there is a fix.

Report it privately through GitHub instead:

1. Go to the [Security tab](https://github.com/qpqjs/quidproquo/security) of this repository.
2. Choose **Report a vulnerability**, or go straight to the [report form](https://github.com/qpqjs/quidproquo/security/advisories/new).
3. Fill in the form and submit it.

Only you and the maintainers can see the report.

## What to include

The more of this you can give, the faster the problem can be confirmed:

- The package and version affected.
- What the problem is and what someone could do with it.
- Steps to reproduce it, or a small example that shows it.
- Any fix or workaround you already know of.

Please leave real secrets, credentials and personal data out of the report. Use made-up values in examples.

## What happens next

A maintainer will reply on the report to confirm it has been received and may ask follow-up questions there. If the problem is confirmed, the fix goes out in a new release and a security advisory is published on this repository. You will be credited in the advisory unless you ask not to be.

Please give the maintainers a reasonable chance to release a fix before you share the details anywhere else.

## Supported versions

quidproquo is pre-1.0 and every package is released together under one version number. Two lines get security fixes:

| Version | Branch | Security fixes |
| --- | --- | --- |
| Latest release | `main` | Yes |
| 0.0.x | `LTS-0.0.x` | Yes |
| Anything else | | No, upgrade to the latest release |

An older line that is still looked after has its own long-term support branch, named `LTS-<version>`. A security fix goes into the latest release first and is then released on each long-term support branch it applies to. When you report a problem, say which version you are on so the fix reaches the right line.

## Out of scope

This policy covers the code in this repository. A problem in an application built with quidproquo belongs with the people who run that application. A problem in a third-party dependency is best reported to that project, but do tell us if quidproquo makes it worse or needs a release to pick up the fix.
