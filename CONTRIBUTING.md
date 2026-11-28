# Contributing to GridMD

Thank you for considering a contribution.

## Before making changes

- Read `docs/SPECIFICATION.md` before changing parsing or formula behaviour.
- Keep the parser and formula engine independent of the browser UI.
- Add tests for new syntax, functions and edge cases.
- Preserve unknown metadata and directives whenever practical.
- Do not introduce formula evaluation through `eval()` or `Function()`.

## Local checks

```bash
npm test
npm run build
```

## Contributions and licensing

By submitting a contribution for inclusion, you agree that it is provided under the Apache License 2.0, subject to the terms of that license. Please do not submit code or assets that you do not have the right to contribute.

Copyright in existing SimBizz contributions remains with SimBizz. Contributions do not transfer ownership of the GridMD name or SimBizz trademarks.
