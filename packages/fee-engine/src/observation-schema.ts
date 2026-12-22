/**
 * Shared observation schema for OpenFeeLedger.
 *
 * - Strict field validation and ISO-8601 UTC timestamps (.000Z).
 * - Never converts null to 0: missing or unconfirmed observations MUST carry
 *   value: null and sourceState in ("unavailable" | "empty" | "error").
 */

export const FEE_SCHEMA_VERSION = "1.0.0" as const;

export type RightsStatus = "confirmed" | "restricted" | "unknown";
export type ObservationBasis = "synthetic" | "official_published" | "user_supplied" | "estimated";
export type SourceState = "success" | "empty" | "stale" | "unavailable" | "error";

export interface FeeObservation {
  schemaVersion: typeof FEE_SCHEMA_VERSION;
  platform: string;
  entityId: string;
  metric: string;
  value: number | null;
  unit: string;
  observedAt: string;
  basis: ObservationBasis;
  sourceId: string;
  sourceState: SourceState;
  rightsStatus: RightsStatus;
  sourceUrl?: string;
}

const VALID_STATES = new Set<SourceState>(["success", "empty", "stale", "unavailable", "error"]);
const VALID_RIGHTS = new Set<RightsStatus>(["confirmed", "restricted", "unknown"]);
const VALID_BASIS = new Set<ObservationBasis>([
  "synthetic",
  "official_published",
  "user_supplied",
  "estimated",
]);

export function validateObservation(o: FeeObservation): Readonly<FeeObservation> {
  if (!o || typeof o !== "object" || Array.isArray(o)) {
    throw new Error("invalid observation object");
  }
  if (o.schemaVersion !== FEE_SCHEMA_VERSION) {
    throw new Error(`unsupported schemaVersion ${String(o.schemaVersion)}`);
  }
  if (!VALID_STATES.has(o.sourceState)) {
    throw new Error(`invalid sourceState ${String(o.sourceState)}`);
  }
  if (!VALID_RIGHTS.has(o.rightsStatus)) {
    throw new Error(`invalid rightsStatus ${String(o.rightsStatus)}`);
  }
  if (!VALID_BASIS.has(o.basis)) {
    throw new Error(`invalid basis ${String(o.basis)}`);
  }
  if (
    typeof o.observedAt !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(o.observedAt) ||
    !Number.isFinite(Date.parse(o.observedAt)) ||
    new Date(o.observedAt).toISOString() !== o.observedAt
  ) {
    throw new Error(`invalid UTC timestamp ${String(o.observedAt)}`);
  }

  // Never convert null to zero: missing/unavailable states MUST be null.
  if (o.sourceState === "success" || o.sourceState === "stale") {
    if (typeof o.value !== "number" || !Number.isFinite(o.value)) {
      throw new Error(`numeric value required for state ${o.sourceState}`);
    }
  } else if (o.value !== null) {
    throw new Error(`missing/unavailable data must be null (never 0) for state ${o.sourceState}`);
  }

  return Object.freeze({ ...o });
}
