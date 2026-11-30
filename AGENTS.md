# LWC Project Instructions

## Package Manager

**Always use `yarn`, never `npm`.** This project uses yarn for dependency management.

## Common Commands

```bash
# Install dependencies
yarn

# Run tests
yarn test

# Run tests for a specific package
yarn test packages/@lwc/ssr-compiler

# Build all packages
yarn build

# Lint
yarn lint

# Format code
yarn format

# Run bundlesize checks
yarn bundlesize
```

## Repository Structure

This is a monorepo containing multiple packages under `packages/@lwc/`.

## Testing

Tests are colocated with source code in `__tests__` directories within each package.

## Deprecated Packages

`@lwc/engine-server` is deprecated. Do not change it except for version bumps.

## Pull Requests and Issues

`gh pr create --body` skips `.github/PULL_REQUEST_TEMPLATE.md`. Copy the template into the body and fill in every section. Fill in "AI disclosure" when the accountable human is an external contributor (not a repository maintainer or Salesforce employee); otherwise delete it. Never present yourself as human in a pull request, issue, or comment.
