import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const REAL_LOOKING = {
  STRIPE_SECRET_KEY: "sk_test_1",
  STRIPE_WEBHOOK_SECRET: "whsec_1",
  STRIPE_PRICE_ID_MONTHLY: "price_m",
  STRIPE_PRICE_ID_YEARLY: "price_y",
};

// The config is cached in the module, so each test loads a fresh copy.
async function loadConfig(env: Record<string, string>) {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  const { getBillingConfig } = await import("@/lib/stripe");
  return getBillingConfig();
}

describe("getBillingConfig", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllEnvs());

  it("returns the prices and webhook secret when everything is set", async () => {
    expect(await loadConfig(REAL_LOOKING)).toMatchObject({
      webhookSecret: "whsec_1",
      prices: { monthly: "price_m", yearly: "price_y" },
    });
  });

  it.each(Object.keys(REAL_LOOKING))("is off when %s is a placeholder or empty", async (name) => {
    expect(await loadConfig({ ...REAL_LOOKING, [name]: "your_value_here" })).toBeNull();
    expect(await loadConfig({ ...REAL_LOOKING, [name]: "" })).toBeNull();
  });
});
