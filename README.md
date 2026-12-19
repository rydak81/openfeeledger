# OpenFeeLedger

Open-source US marketplace fee dataset, profit calculator, and MCP server for multi-channel sellers.

OpenFeeLedger publishes dated fee schedules for **Amazon US, Walmart Marketplace, TikTok Shop US, eBay US, Etsy, and Shopify**, then uses those tables to compare take-rates and unit economics. Unknown costs stay unknown. They are never treated as zero.

![OpenFeeLedger calculator comparing marketplace fees and net margin](screenshots/calculator.png)

## What you get

- **Open fee tables** in JSON and YAML, with a JSON Schema, official marketplace source URLs, and verification dates
- **TypeScript fee engine** for flat, whole-price, and marginal tiers, plus marketplace-specific rules such as eBay per-order fees, Etsy Offsite Ads, and Shopify plan rates
- **stdio MCP server** with `get_fees`, `calculate_margin`, and `compare_marketplaces`
- **Web calculator** for side-by-side US marketplace comparison

## Quick start

Requirements: Node.js 22+ and pnpm.

```bash
git clone https://github.com/rydak81/openfeeledger.git
cd openfeeledger

# Engine and MCP tests
npm test

# Web calculator
cd apps/web
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Run the MCP server from the repo root:

```bash
node packages/mcp-server/src/server.ts
```

## MCP setup

Use an absolute path to this clone.

### Claude Desktop

Add this to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "openfeeledger": {
      "command": "node",
      "args": ["/absolute/path/to/openfeeledger/packages/mcp-server/src/server.ts"]
    }
  }
}
```

### Cursor

Add this to `.cursor/mcp.json` in the project, or to your global Cursor MCP config:

```json
{
  "mcpServers": {
    "openfeeledger": {
      "command": "node",
      "args": ["/absolute/path/to/openfeeledger/packages/mcp-server/src/server.ts"]
    }
  }
}
```

The server speaks MCP over stdio and returns the published US fee tables.

## Dataset format

Canonical files live in [`data/`](data/):

| File | Purpose |
| --- | --- |
| `fees-us-2026.json` | Machine-readable US fee dataset |
| `fees-us-2026.yaml` | Same dataset in YAML |
| `schema.json` | JSON Schema for the dataset |
| `synthetic-demo.json` | Invented fixture used by tests |

Each marketplace record includes:

- `slug`, `name`, and category schedules
- `sourceUrl` pointing at the marketplace's official fee or pricing page
- `verifiedAt` as `YYYY-MM-DD`
- fee fields such as referral tiers, listing fees, payment processing, and monthly plan cost
- `fulfillmentFeeDefault: null` when fulfillment cost depends on the SKU

Null means unknown. A missing fulfillment fee, product cost, or ad spend stays `null` in engine and MCP output. The calculator displays those values as **unknown**.

## How fees are sourced and verified

Every published rate is taken from the marketplace's own fee page and stored with that URL and the date it was checked:

| Marketplace | Official source | Verified |
| --- | --- | --- |
| Amazon US | [sell.amazon.com/pricing](https://sell.amazon.com/pricing) | 2026-11-12 |
| Walmart Marketplace US | [marketplace.walmart.com/pricing](https://marketplace.walmart.com/pricing/) | 2026-11-20 |
| TikTok Shop US | [TikTok Shop seller fee schedule](https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en) | 2026-12-07 |
| eBay US | [eBay selling fees](https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822) | 2026-11-20 |
| Etsy US | [Etsy fees and taxes](https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy) | 2026-11-16 |
| Shopify US | [shopify.com/pricing](https://www.shopify.com/pricing) | 2026-12-18 |

If a marketplace page and this dataset disagree, the marketplace page wins. Please open a fee-change issue with the official URL and the date you checked it.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Fee updates should cite the official page, keep JSON/YAML/web copies in sync, and leave unknown costs as `null`.

## Disclaimer

Marketplace fees change. Category mappings in this project are simplified for comparison and may not match every listing. Always verify the current schedule with the marketplace before you price, list, or buy inventory. OpenFeeLedger is provided as-is and is not tax, legal, accounting, or marketplace advice.

## License

Apache License 2.0. Copyright 2026 Ryan Dacus. See [LICENSE](LICENSE).
