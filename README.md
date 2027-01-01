# OpenFeeLedger

Compare selling fees across six US channels, test an Amazon fulfillment change against a catalog and ask the same questions through a read-only MCP server. All estimates use USD.

## Try the 2027 Amazon Margin Impact Analyzer

Open [Amazon 2027](http://localhost:3000/amazon-2027) on your local installation. On the [import screen](screenshots/catalog-upload.png), select **Try sample catalog** or [download the sample CSV](examples/amazon-2027-sample.csv). The four invented SKUs show $132.50 in monthly losses, $11.25 in gains and a net change of −$121.25 per month. DESK-01 falls from 21% to 19%. The model suggests $25.39 to restore a 20% contribution margin.

![Sample catalog showing margin exceptions and target prices](screenshots/amazon-2027.png)

1. Start with the [CSV template](examples/amazon-2027-template.csv). Match the current and proposed US FBA fulfillment fees for each SKU from your own fee preview. Use comparable periods and separate seasonal charges. [Amazon’s January 15, 2027 update](https://sellingpartners.aboutamazon.com/update-to-us-referral-and-fulfillment-by-amazon-fees-for-2027) reports an average change. Individual items can move in either direction.
2. Upload a UTF-8 CSV or TSV with headers, or paste spreadsheet rows. Save Excel files as CSV first. The browser accepts up to 5,000 records and 2 MiB. Protect leading zeros by treating SKU identifiers as text in your spreadsheet.
3. Review excluded records, then filter for **Newly below**. Expand a row to check the inputs. Fix problems in the original file and reload it. Search and filters change the view. The results download includes every valid row.
4. Use **Hide SKUs in exports** to substitute record numbers for identifiers and remove them from the issues file. Amounts remain visible. Review exports before sharing.

| Column | Meaning |
| --- | --- |
| `sku` | Unique case-sensitive identifier, up to 120 characters |
| `monthlyUnits` | Whole units per month from 0 to 1,000,000 |
| `salePrice` | Positive price per unit |
| `referralPct` | Flat referral percentage. Enter 15 for 15% |
| `cogs`, `adSpend`, `otherCost` | Product, advertising and remaining fixed costs per unit |
| `oldFulfillment`, `newFulfillment` | Current and proposed fulfillment charges per unit |
| `targetMarginPct` | Target contribution margin. Referral plus target must be below 100% |

Use nonnegative amounts up to $1,000,000 with at most two decimals and no currency symbols or grouping separators. Every column is required. Use 0 only for confirmed zero costs. Blank costs and all occurrences of duplicate SKUs are excluded. A catalog without valid rows has unknown totals.

The analyzer deducts the rounded referral charge, costs and fulfillment from the price. It uses unrounded margins for target status. Monthly change equals the per-unit contribution change times volume, annualized over 12 months. Suggested prices keep the current price if sufficient, otherwise round up to meet the target. This scenario holds volume, costs and referral percentage constant. Recheck minimum fees, category and size tiers, price thresholds and seasonal charges before changing a listing. The tool has no live rate lookup, settlement import or store write access.

## Compare an order

![Calculator with per-channel contribution and fee comparison](screenshots/calculator.png)

Open [the calculator](http://localhost:3000) and enter one order. Switch between the table and [chart view](screenshots/chart.png) to compare contribution, margin or fees. Hover over an order split or focus a row with the keyboard to inspect its dollar amounts. Expand a channel to override costs, see source dates, solve for a target price and inspect the matching MCP arguments. Use **Channel settings** to choose a Shopify plan, allocate the monthly subscription, price an external gateway, set Etsy Offsite Ads or confirm an eligible TikTok promotion. The [methodology page](http://localhost:3000/sources) lists sources and assumptions. The [changelog](http://localhost:3000/changelog) records dated verification notes.

- Revenue includes buyer-paid shipping and excludes sales tax. Buyer tax affects eBay fees and applicable Etsy and Shopify processing charges. The estimator assumes a single unit per order. Individual marketplace discounts and exceptions can affect actual charges.
- Dollar amounts use cents, rates use hundredths of a percentage point and each modeled charge rounds half up. The order calculator requotes tiers for target prices. A general category substitution in a comparison is flagged where a channel uses category-specific fees.
- Contribution deducts modeled fees, product cost, fulfillment and ads. Unknown expenses leave `netProfit` and `netMarginPct` null. `contributionBeforeUnconfirmed` is a subtotal. Enter the actual external processor charge when using a third-party gateway. Subscriptions, overhead, returns and storage are excluded unless explicitly allocated.
- Calculated results carry an estimate basis. The source verification date describes a published schedule. Use statements to confirm settled amounts.

## Run locally

Use Node.js 22.18+ or Node 24 LTS and pnpm 10. Install both dependency sets from the repository root.

```sh
git clone https://github.com/rydak81/openfeeledger.git
cd openfeeledger
npm ci
pnpm --dir apps/web install --frozen-lockfile
npm run dev:web
```

For hosting, include the repo root and shared packages in the build context. Set `OPENFEELEDGER_SITE_URL` to your public HTTPS origin at build and runtime for canonical tags, social images, sitemap, MCP setup and origin checking. Vercel production host metadata is used for site links when available. Run `npm run build:web` then `pnpm --dir apps/web start` on a Node host. The HTTP endpoint requires a server runtime.

## Connect an AI assistant

The [developer page](http://localhost:3000/developers) shows the endpoint and tool list. For local stdio, run `npm ci` in the repository root. Configure your MCP client with an absolute path to Node if necessary and the path to your clone.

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

For Streamable HTTP, point a compatible client at `/mcp` on your deployment. It accepts stateless POST requests up to 256 KiB. Hosted assistants generally require reachable HTTPS. This anonymous endpoint exposes only calculations and public fee schedules. Configure request limits and logging appropriately before public access.

| Tool | Use |
| --- | --- |
| `get_fees` | Look up sources, category slugs and comparable keys. Optional marketplace and category filters |
| `list_sources` | List each marketplace's official source URL, verified date, and unpublished fulfillment default. Optional marketplace filter |
| `calculate_margin` | Estimate one order with a marketplace, sale price and known costs |
| `compare_marketplaces` | Compare six channels using a common category key and optional per-channel overrides |
| `calculate_target_price` | Add `targetMarginPct` to a complete order to seek a price at or above the current one |
| `analyze_fee_changes` | Pass `rows` with 1–100 records using the template field names and JSON numbers |

Example tool arguments for the [Walmart furniture schedule](https://marketplace.walmart.com/pricing/) yield a $60 referral fee.

```json
{"marketplace":"walmart","category":"furniture","salePrice":500,"cogs":220,"fulfillmentCost":42,"adSpend":0}
```

Jewelry uses the `jewelry` comparable key. At $400, Amazon US and Walmart US each charge a $57.50 referral fee under the published marginal schedule. Compare channels with:

```json
{"category":"jewelry","salePrice":400}
```

List citation fields without the full fee tables:

```json
{"marketplace":"etsy"}
```

Call `list_sources` with those arguments. Etsy US returns the official fees article and verified date `2026-12-29`. A missing fulfillment default stays `null`.

Watches uses the `watches` comparable key. The [Amazon referral fee examples](https://sellercentral.amazon.com/help/hub/reference/external/GTG4BAWSY39Z98Z3) charge $240.00 on a $1,500.00 watch and $405.00 on a $7,000.00 watch. Compare channels with:

```json
{"category":"watches","salePrice":2000}
```

Related maker costing lives on [OpenMakerLedger](https://openmakerledger.apps.grok.bot) ([repository](https://github.com/rydak81/openmakerledger)). Marketplace research context is on [MarketplaceBeta](https://marketplacebeta.com).

**MCP v2 migration.** Read `structuredContent` or the equivalent JSON text. Comparison results now live under `results`. Unknown arguments, unsupported categories, negative amounts and numeric strings are rejected. Check `isError`, `warnings`, `unconfirmedFields` and `approximateCategory` before recommending any change. Discovery and ping use the official MCP SDK.

**Privacy.** Website calculations and file parsing run in the browser. They do not call MCP, save catalog contents to storage or send seller inputs to a server. Using MCP separately sends tool arguments to the selected server and results to the client. An assistant may share those results with its provider, including when using stdio. Never include credentials, account exports or unnecessary identifiers.

## Dataset and verification

The web app and MCP server import the same [fee engine](packages/fee-engine/src) and [canonical JSON](data/fees-us-2026.json). `npm run data:check` validates the [schema](data/schema.json), tier boundaries and generated [YAML](data/fees-us-2026.yaml). After editing the JSON, use `npm run data:generate`. The [synthetic fixture](data/synthetic-demo.json) contains invented observation examples.


## How fees are sourced and verified

Every published rate is taken from the marketplace's own fee page and stored with that URL and the date it was checked:

| Marketplace | Official source | Verified |
| --- | --- | --- |
| Amazon US | [sell.amazon.com/pricing](https://sell.amazon.com/pricing) | 2026-12-28 |
| Walmart Marketplace US | [marketplace.walmart.com/pricing](https://marketplace.walmart.com/pricing/) | 2026-12-28 |
| TikTok Shop US | [TikTok Shop seller fee schedule](https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en) | 2026-12-28 |
| eBay US | [eBay selling fees](https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822) | 2026-12-28 |
| Etsy US | [Etsy fees and taxes](https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy) | 2026-12-29 |
| Shopify US | [shopify.com/pricing](https://www.shopify.com/pricing) | 2027-01-01 |

If a marketplace page and this dataset disagree, the marketplace page wins. Please open a fee-change issue with the official URL and the date you checked it.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Fee updates should cite the official page, regenerate YAML, and leave unknown costs as `null`.

## Disclaimer

Marketplace fees change. Category mappings in this project are simplified for comparison and may not match every listing. Always verify the current schedule with the marketplace before you price, list, or buy inventory. OpenFeeLedger is provided as-is and is not tax, legal, accounting, or marketplace advice.

## License

Apache License 2.0. Copyright 2026 Ryan Dacus. See [LICENSE](LICENSE).
