import { Logo } from "@/components/brand/Logo";
import { HomeLink } from "@/components/homepage/HomeLink";
import {
  AI_LINK,
  FEATURES_LINK,
  FORGOT_PASSWORD_PATH,
  PRICING_LINK,
  REGISTER_PATH,
  SIGN_IN_LINK,
  TOP_HREF,
  type HomeLinkData,
} from "@/components/homepage/links";
import { Container } from "@/components/homepage/Section";

const FOOTER_COLUMNS: { title: string; links: HomeLinkData[] }[] = [
  { title: "Product", links: [FEATURES_LINK, AI_LINK, PRICING_LINK] },
  {
    title: "Account",
    links: [
      SIGN_IN_LINK,
      { label: "Create account", href: REGISTER_PATH },
      { label: "Forgot password", href: FORGOT_PASSWORD_PATH },
    ],
  },
];

export function HomeFooter() {
  return (
    <footer className="pt-14 pb-8 text-[0.9375rem] text-muted-foreground">
      <Container className="grid grid-cols-2 gap-x-[clamp(3rem,8vw,7rem)] gap-y-10 sm:grid-cols-[1fr_auto_auto]">
        <div className="col-span-full sm:col-span-1">
          <HomeLink href={TOP_HREF} className="inline-block text-foreground pointer-coarse:-my-1 pointer-coarse:py-1">
            <Logo />
          </HomeLink>
          <p className="mt-3">Store Smarter. Build Faster.</p>
        </div>
        {FOOTER_COLUMNS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h3 className="mb-2 font-semibold text-foreground">{title}</h3>
            {links.map(({ label, href }) => (
              <HomeLink
                key={href}
                href={href}
                className="block py-1.25 pointer-coarse:py-2.25 transition-colors hover:text-foreground"
              >
                {label}
              </HomeLink>
            ))}
          </nav>
        ))}
        <p className="col-span-full border-t pt-6 text-sm">
          © {new Date().getFullYear()} DevStash. All rights reserved.
        </p>
      </Container>
    </footer>
  );
}
