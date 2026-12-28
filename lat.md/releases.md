# Releases

How a version gets from `main` to npm and then into n8n. Publishing happens only in GitHub Actions, because n8n requires an npm provenance statement for community nodes.

## Publishing to npm

`npm run release` (`n8n-node release`) behaves differently by environment: locally it prepares and tags a version, in GitHub Actions it publishes that version.

- **Locally** it runs lint and build, then `release-it` bumps the version, updates `CHANGELOG.md`, commits, tags, pushes and creates the GitHub release. It needs a clean, up-to-date `main` and does not publish to npm.
- **In CI** the pushed tag starts `.github/workflows/publish.yml`, which runs the same command. The CLI detects `GITHUB_ACTIONS`, reruns lint and build, and runs `npm publish` with provenance, signed through the job's `id-token: write` permission.

The n8n docs page describes `release` as publishing to npm after `npm login`; the installed CLI does that only with `--publish`. Don't use that flag: such a version has no provenance and can't be verified. `prepublishOnly` runs `n8n-node prerelease`, which blocks a plain `npm publish`.

Neither path runs the tests. They run in `.github/workflows/ci.yml` on pull requests and pushes to `main`, so check that CI is green before releasing.

Both workflows pin Node 24, because `isolated-vm` (via `@n8n/node-cli`) doesn't compile on Node 26, and npm 11.6.0, because later versions can fail `npm ci` on optional platform dependencies.

## n8n verification

Verified nodes can be installed on n8n Cloud, not only on self-hosted n8n. The package is approved in the [n8n Creator Portal](https://creators.n8n.io/nodes/n8n-nodes-chatagent/integration) and waiting for its launch.

After launch, n8n watches npm and rolls out new versions itself after a brief guideline check. New nodes and updates both ship about every two weeks, around the beginning and middle of the month, so an npm release doesn't reach verified users at once.

Every release therefore has to keep meeting the [verification guidelines](https://docs.n8n.io/connect/create-nodes/build-your-node/reference/verification-guidelines.md). The ones that constrain this package:

- One regular node per package (see [[nodes#Single regular node]]).
- No runtime dependencies, and no access to environment variables or the file system.
- MIT license, a public repository, and npm repository and author details that match it.
- UI text and docs in English only.
- `npx @n8n/scan-community-package n8n-nodes-chatagent` passes. It is stricter than local lint because it ignores `eslint-disable` comments.
