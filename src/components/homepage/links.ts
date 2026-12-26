import { SIGN_IN_PATH } from "@/lib/auth-redirect";

export interface HomeLinkData {
  label: string;
  href: string;
}

export const REGISTER_PATH = "/register";
export const FORGOT_PASSWORD_PATH = "/forgot-password";

export const TOP_HREF = "#top";

export const FEATURES_LINK: HomeLinkData = { label: "Features", href: "#features" };
export const AI_LINK: HomeLinkData = { label: "AI", href: "#ai" };
export const PRICING_LINK: HomeLinkData = { label: "Pricing", href: "#pricing" };
export const SIGN_IN_LINK: HomeLinkData = { label: "Sign In", href: SIGN_IN_PATH };
