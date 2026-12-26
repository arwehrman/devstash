import { z } from "zod";

export const BILLING_INTERVAL_SCHEMA = z.enum(["monthly", "yearly"], "Choose a plan");

export type BillingInterval = z.infer<typeof BILLING_INTERVAL_SCHEMA>;
