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
4. Keep `data/fees-us-2026.json`, `data/fees-us-2026.yaml`, and `apps/web/src/lib/fees-us-2026.json` in sync.
5. Do not add secrets, tokens, personal seller data, or private account exports.

## Local setup

```bash
# Engine and MCP tests (Node 22+)
npm test

# Web calculator
cd apps/web
pnpm install
pnpm dev
```

The calculator runs at [http://localhost:3000](http://localhost:3000).

## Dataset updates

1. Edit `data/fees-us-2026.json` and `data/fees-us-2026.yaml`.
2. Copy the JSON into `apps/web/src/lib/fees-us-2026.json`.
3. Confirm the file still matches `data/schema.json`.
4. Run `npm test` and `pnpm --dir apps/web build`.
5. In the pull request, link the official fee page and the verification date.

## Pull requests

- Keep changes focused.
- Include tests when fee math or MCP behavior changes.
- Describe which marketplace pages you checked.

By contributing, you agree that your contributions are licensed under Apache-2.0.
