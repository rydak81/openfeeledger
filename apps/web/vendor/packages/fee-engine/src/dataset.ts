import data from "../../../data/fees-us-2026.json" with { type: "json" };
import type { FeeDataset } from "./engine.ts";
export const DATASET = data as FeeDataset;
