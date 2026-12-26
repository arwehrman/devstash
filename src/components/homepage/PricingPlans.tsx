"use client";

import { useState } from "react";
import { cn } from "cn";

import { FadeIn } from "@/components/homepage/FadeIn";
import { HomeButtonLink } from "@/components/homepage/HomeLink";
import { REGISTER_PATH } from "@/components/homepage/links";
import { CheckList, CheckListItem, HighlightBadge } from "@/components/homepage/Section";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/plan-limits";

type BillingPeriod = "monthly" | "yearly";

interface PlanPrice {
  amount: string;
  period?: string;
  note: string;
}

interface Plan {
  name: string;
  prices: Record<BillingPeriod, PlanPrice>;
  features: string[];
  action: string;
  isHighlighted?: boolean;
}

const BILLING_OPTIONS: { value: BillingPeriod; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly, save 25%" },
];

const FREE_PRICE: PlanPrice = { amount: "$0", note: "Free for as long as you like" };

const PLANS: Plan[] = [
  {
    name: "Free",
    prices: { monthly: FREE_PRICE, yearly: FREE_PRICE },
    features: [
      `${FREE_ITEM_LIMIT} items`,
      `${FREE_COLLECTION_LIMIT} collections`,
      "Basic search",
      "Image uploads",
    ],
    action: "Get Started",
  },
  {
    name: "Pro",
    prices: {
      monthly: { amount: "$8", period: "/ month", note: "Billed monthly" },
      yearly: { amount: "$72", period: "/ year", note: "Works out to $6 a month" },
    },
    features: [
      "Unlimited items",
      "Unlimited collections",
      "AI features",
      "Full search",
      "File and image uploads",
      "Custom item types",
      "JSON and ZIP export",
    ],
    action: "Get Pro",
    isHighlighted: true,
  },
];

export function PricingPlans({ heading }: { heading: React.ReactNode }) {
  const [billing, setBilling] = useState<BillingPeriod>("monthly");

  return (
    <>
      <FadeIn className="flex flex-wrap items-end justify-between gap-6">
        {heading}
        <BillingToggle value={billing} onChange={setBilling} />
      </FadeIn>
      <div className="mt-[clamp(2rem,4vw,3rem)] grid gap-5 md:grid-cols-[1fr_1.35fr]">
        {PLANS.map((plan) => (
          <FadeIn key={plan.name} className="min-w-0">
            <PlanCard plan={plan} billing={billing} />
          </FadeIn>
        ))}
      </div>
    </>
  );
}

interface BillingToggleProps {
  value: BillingPeriod;
  onChange: (value: BillingPeriod) => void;
}

// Native radios keep arrow-key navigation.
function BillingToggle({ value, onChange }: BillingToggleProps) {
  return (
    <fieldset className="flex rounded-xl border bg-card p-1">
      <legend className="sr-only">Billing period</legend>
      {BILLING_OPTIONS.map((option) => (
        <label
          key={option.value}
          className="relative flex h-10 cursor-pointer items-center rounded-lg px-4 text-[0.9375rem] text-muted-foreground has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background"
        >
          <input
            type="radio"
            name="billing"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

function PlanCard({ plan, billing }: { plan: Plan; billing: BillingPeriod }) {
  const { name, prices, features, action, isHighlighted } = plan;
  const { amount, period, note } = prices[billing];

  return (
    <article
      className={cn(
        "relative flex h-full flex-col rounded-[1.125rem] border p-[clamp(1.5rem,3vw,2.25rem)]",
        isHighlighted &&
          "border-2 border-item-snippet bg-[color-mix(in_oklab,var(--color-item-snippet)_13%,var(--background))]",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{name}</h3>
        {isHighlighted && <HighlightBadge>Most Popular</HighlightBadge>}
      </div>
      <div aria-live="polite" className="mt-4.5 text-muted-foreground">
        <p>
          <strong className="mr-1 text-[3.5rem] leading-none font-semibold tracking-[-0.04em] text-foreground">
            {amount}
          </strong>{" "}
          {period}
        </p>
        <p className="mt-2 text-[0.9375rem]">{note}</p>
      </div>
      <CheckList className={cn("mt-7 mb-8", isHighlighted && "sm:grid-cols-2")}>
        {features.map((feature) => (
          <CheckListItem key={feature}>{feature}</CheckListItem>
        ))}
      </CheckList>
      {/* Pro goes to registration too until checkout exists. */}
      <HomeButtonLink
        href={REGISTER_PATH}
        variant={isHighlighted ? "default" : "outline"}
        size="large"
        className="mt-auto"
      >
        {action}
      </HomeButtonLink>
    </article>
  );
}
