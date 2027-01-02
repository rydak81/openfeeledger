import { canonical } from "@/lib/site";
import FeeCalculatorClient from "@/components/FeeCalculatorClient";

export const metadata = canonical("/");

const categories = new Set([
  "general",
  "apparel",
  "beauty",
  "electronics",
  "electronics-accessories",
  "collectibles",
  "furniture",
  "kitchen",
  "toys",
  "pets",
  "pre-owned",
  "jewelry",
  "watches",
]);

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const price = first(params.price);
  const category = first(params.category);
  const shipping = first(params.shipping);
  const ads = first(params.ads);
  const initial = {
    ...(price && Number.isFinite(Number(price)) ? { salePrice: price } : {}),
    ...(category && categories.has(category) ? { category } : {}),
    ...(shipping && Number.isFinite(Number(shipping)) ? { buyerShipping: shipping } : {}),
    ...(ads && Number.isFinite(Number(ads)) ? { adSpend: ads } : {}),
    ...(price || category ? { cogs: "", fulfillmentCost: "" } : {}),
  };
  return <FeeCalculatorClient initial={initial} />;
}
