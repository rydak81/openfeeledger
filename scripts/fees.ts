import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import type { FeeDataset } from "../packages/fee-engine/src/engine.ts";
import { channels, marginQuery } from "../packages/fee-engine/src/inputs.ts";
import { deepStrictEqual, ok } from "node:assert";
import { Ajv2020 } from "ajv/dist/2020.js";
import formats from "ajv-formats";
import { parse, stringify } from "yaml";
const fees = JSON.parse(readFileSync("data/fees-us-2026.json", "utf8"));
const ajv = new Ajv2020({ strict: false, multipleOfPrecision: 8 });
formats.default(ajv);
const valid = ajv.compile(JSON.parse(readFileSync("data/schema.json", "utf8")));
if (!valid(fees)) throw new Error(ajv.errorsText(valid.errors));
const { marketplaces } = fees as FeeDataset;
deepStrictEqual(marketplaces.map((m) => m.slug).sort(), [...channels].sort());
for (const m of marketplaces) {
  const keys = m.categories.map((c) => c.comparableKey);
  ok(
    keys.includes("general") && new Set(keys).size === keys.length,
    m.slug + " must have unique keys and a general category",
  );
  ok(new Set(m.categories.map((c) => c.slug)).size === keys.length, m.slug + " has duplicate category slugs");
  for (const { slug, tiers, tierMode } of m.categories) {
    if (tierMode === "flat") {
      deepStrictEqual(tiers, null);
      continue;
    }
    ok(tiers?.length && tiers.at(-1)?.upTo === null, slug + " needs a final open tier");
    let prev = 0;
    for (const tier of tiers.slice(0, -1)) {
      ok(tier.upTo !== null && tier.upTo > prev, slug + " thresholds must increase");
      prev = tier.upTo;
    }
  }
  const promo = m.highValuePromotion;
  if (promo) {
    ok(promo.start <= promo.end && m.slug === "tiktok-shop");
    for (const group of promo.groups) {
      ok(keys.includes(group.category));
      marginQuery.shape.tiktokPromotion.parse(group.key);
    }
  }
}
const path = "data/fees-us-2026.yaml";
if (process.argv.includes("--write")) {
  writeFileSync(
    path,
    "# Generated from fees-us-2026.json by npm run data:generate\n" + stringify(fees, { lineWidth: 0 }),
  );
  copyFileSync("data/fees-us-2026.json", "apps/web/src/lib/fees-us-2026.json");
  copyFileSync("data/changelog.json", "apps/web/src/lib/changelog.json");
}
deepStrictEqual(parse(readFileSync(path, "utf8")), fees, "Regenerate YAML with npm run data:generate");
deepStrictEqual(
  JSON.parse(readFileSync("apps/web/src/lib/fees-us-2026.json", "utf8")),
  fees,
  "Regenerate the web dataset copy with npm run data:generate",
);
deepStrictEqual(
  JSON.parse(readFileSync("apps/web/src/lib/changelog.json", "utf8")),
  JSON.parse(readFileSync("data/changelog.json", "utf8")),
  "Regenerate the web changelog copy with npm run data:generate",
);
