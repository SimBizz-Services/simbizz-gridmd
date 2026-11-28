# Contributing to SimBizz GridMD

SimBizz welcomes issue reports, bug descriptions, feature suggestions, and technical discussion.

## Before proposing changes

- Read `docs/SPECIFICATION.md` before suggesting changes to GridMD syntax or formula behaviour.
- Keep the parser and formula engine independent of the browser UI.
- Include tests for proposed behaviour and edge cases.
- Do not introduce formula evaluation through `eval()` or `Function()`.
- Do not include code, documentation, or assets that you do not have the right to submit.

## Local checks

```bash
npm test
npm run build
```

## SimBizz ownership and code contributions

The official SimBizz GridMD project is maintained and owned by SimBizz. SimBizz intends to retain sole copyright ownership of the code and other materials accepted into the official upstream repository.

**Third-party code contributions are not accepted for merging unless the contributor has first signed a separate written copyright-assignment agreement in favour of SimBizz.** A pull request alone, a GitHub contribution, or the Apache-2.0 licence does not transfer copyright ownership to SimBizz.

Until such an agreement is provided and accepted, please submit issue reports, suggestions, or discussion rather than code intended for inclusion. Contributors retain the rights in their own independent work and may use the Apache-2.0 rights granted by this project when working with the existing licensed code.

This policy does not prevent anyone from using, modifying, or redistributing the released software under the Apache License, Version 2.0. It protects SimBizz's ownership of the official upstream contributions and its brand.
