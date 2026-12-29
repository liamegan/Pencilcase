# Changesets

This folder is managed by [Changesets](https://github.com/changesets/changesets).

When a PR changes a published package in a way that should ship, run:

```sh
pnpm changeset
```

Pick the packages it changes and the bump for each (patch, minor or major) and write a short summary, which becomes the changelog entry. Commit the generated file with the PR. Changes to docs, tests or tooling don't need one.

When changesets land on `main`, the Release workflow opens or updates a "chore: release packages" PR that bumps the version and writes each package's `CHANGELOG.md`. Merging that PR publishes to npm.
