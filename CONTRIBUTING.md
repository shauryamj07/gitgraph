# Contributing to GitGraph

Thank you for helping improve **GitGraph**! Contributions of all sizes—bug fixes, parser language heuristics, layout refinements, and docs—are welcome.

## Local Development

1. Fork this repository and clone your fork:
   ```bash
   git clone https://github.com/shauryamj07/gitgraph.git
   cd gitgraph
   ```
2. Install dependencies and start the Next.js 15 dev server:
   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000). GitGraph works out of the box with `gitgraph/workspace`, local folders, or its built-in static analyzer—no paid keys required.

## Verification Checklist Before Opening a PR

Please run the checks below and ensure all pass:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

If you modified `src/lib/` modules, also run unit tests:

```bash
node --experimental-strip-types --test src/lib/__tests__/*.test.ts
```

## Guidelines

- Keep everything `$0` / zero-database compatible (IndexedDB / browser storage only).
- Never commit `.env*` files, API keys, or tokens.
- Keep PRs focused and include a short screenshot or before/after note for UI changes.
