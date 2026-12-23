import { z } from "zod";

// All money is USD. Work in cents and hundredths of a percentage point.
// Input limits keep products below Number.MAX_SAFE_INTEGER.
export const money = z.number().min(0).max(1_000_000).multipleOf(0.01);
export const percentage = z.number().min(0).max(100).multipleOf(0.01);
export const cents = (usd: number) => Math.round(usd * 100);
export const dollars = (amount: number) => amount / 100;
export const bps = (pct: number) => Math.round(pct * 100);
export const roundRate = (numerator: number) => Math.floor((numerator + 5000) / 10000);
export const charge = (amount: number, pct: number) => roundRate(amount * bps(pct));
export const asPercent = (n: number, d: number) => Math.round((n * 10000) / d) / 100;
