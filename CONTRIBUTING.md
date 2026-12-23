# Contributing to OpenFeeLedger

Thanks for helping keep the fee tables accurate and the calculator honest.

## Ways to contribute

- Report a fee change with the **Fee change report** issue template.
- Propose another marketplace with the **New marketplace** issue template.
- Fix calculator math, MCP tools, docs, or accessibility issues in a pull request.

## Ground rules

1. Cite the marketplace's official fee or pricing page. Do not copy rates from third-party blogs, scrapers, or reseller tools.
2. Record the date you verified the official page in `verifiedAt` (`YYYY-MM-DD`).
3. Keep unknown or unconfirmed costs as `null`. Never coerce a missing fulfillment fee, COGS, or ad spend to `0`.
4. Edit only the canonical JSON schedule. Regenerate the YAML and web copies with `npm run data:generate`. The website and MCP server import the shared dataset.
5. Do not add secrets, tokens, personal seller data, or private account exports.

## Local setup

Use Node.js 22.18+ or Node 24 LTS and pnpm 10. Run commands from the repository root.

```sh
npm ci
pnpm --dir apps/web install --frozen-lockfile
npm run dev:web
```

The calculator runs at [http://localhost:3000](http://localhost:3000).

## Verification

```sh
npm run data:check
npm run typecheck
npm test
npm run build:web
npx playwright install chromium
npm run test:web
```

The browser tests start the production server on loopback port 3498. Use `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for a system Chromium installation.

## Dataset updates

1. Update `data/fees-us-2026.json` and its version and timestamp. Update only the verification dates of sources you checked.
2. Add boundary examples on either side of a changed tier. Keep calculations in integer cents and rates in hundredths of a percentage point.
3. Run `npm run data:generate`, then run the checks above. That command refreshes the YAML file and the web copies in `apps/web/src/lib`.
4. In the pull request, link the official fee page, verification date and effective dates when available.

## Pull requests

- Keep changes focused.
- Include tests when fee math or MCP behavior changes.
- Describe which marketplace pages you checked.

By contributing, you agree that your contributions are licensed under Apache-2.0.
