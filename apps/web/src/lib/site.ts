export const repo = "https://github.com/rydak81/openfeeledger";
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
export const origin = process.env.OPENFEELEDGER_SITE_URL || (host ? "https://" + host : undefined);

export const canonical = (path: string) =>
  origin ? { alternates: { canonical: new URL(path, origin).href } } : {};
