# Contributing to MCCP Documentation

Thanks for your interest in helping! This repository is a **public
verification trail** for the MolePin → MCCP journey, not a typical
software project. That shapes what contributions look like.

## What we welcome

1. **Verification reports.** You looked up a contract address or transaction
   hash from the docs and what you found differs from what we claim. File a
   "Verification Question" issue.
2. **Reproduction failures.** You tried to run a script or deploy a contract
   following our docs and it didn't work. File a "Reproduction Issue".
3. **Korean / English parity fixes.** The bilingual docs in `docs/` and
   `ko/docs/` should describe the same facts. If they drift, open a PR.
4. **New protocol comparisons.** If a cross-chain protocol we evaluated has
   changed materially (new chain support, new fee model, security incident),
   PRs against `docs/07-protocol-comparison.md` are welcome.
5. **Code samples improvements.** Bug fixes, gas optimizations, or clearer
   patterns in `sourcecode/`. Keep them framework-agnostic where possible.

## What we don't accept

- **Speculative roadmap changes.** The Phase 1-4 plan is intentional. Open
  an issue to discuss before submitting a PR that rewrites it.
- **Rewrites of the "as it happened" narrative.** Docs 01-06 document a
  real chronological journey. Don't sanitize what went wrong; the failures
  are the most useful part.
- **PRs that remove evidence.** Stuck transaction hashes, failed quotes,
  registry snapshots — these stay even when they're embarrassing.

## Style

- **English first** under `docs/`, **Korean mirror** under `ko/docs/`.
  Keep the filenames identical (`docs/04-the-tron-failure.md` →
  `ko/docs/04-the-tron-failure.md`).
- Numbers and addresses must match exactly across both languages.
- Use fenced code blocks for addresses, hashes, and CLI output.
- Use tables for protocol/fee comparisons.

## Commit messages

```
<area>: <one-line summary>

<optional longer description>

Refs: #<issue-number>
```

Areas: `docs`, `ko`, `contracts`, `scripts`, `relayer`, `explorer`,
`whitepaper`, `pitch`, `infra`.

## Code review

All PRs require at least one maintainer review. Verification-evidence PRs
(re-checking on-chain data) may be merged faster; design / roadmap PRs
will get longer discussion.

## Code of conduct

Be specific, be technical, be patient. This work touches money on multiple
chains — wrong-but-confident contributions cost real users real funds.
"I don't know" is a respected answer.
