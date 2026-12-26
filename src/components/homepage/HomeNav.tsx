"use client";

import { useSyncExternalStore } from "react";
import { Menu } from "lucide-react";
import { cn } from "cn";

import { Logo } from "@/components/brand/Logo";
import { HomeButtonLink, HomeLink } from "@/components/homepage/HomeLink";
import {
  FEATURES_LINK,
  PRICING_LINK,
  REGISTER_PATH,
  SIGN_IN_LINK,
  TOP_HREF,
} from "@/components/homepage/links";
import { Container } from "@/components/homepage/Section";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV_LINKS = [FEATURES_LINK, PRICING_LINK];
const MOBILE_LINKS = [...NAV_LINKS, SIGN_IN_LINK];
const SCROLL_THRESHOLD = 16; // px

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

function useIsScrolled() {
  return useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > SCROLL_THRESHOLD,
    () => false,
  );
}

export function HomeNav() {
  const isScrolled = useIsScrolled();

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-20 border-b transition-colors duration-250",
        isScrolled ? "bg-background/94" : "border-transparent bg-background/40",
      )}
    >
      <Container className="flex h-16 items-center gap-3 md:gap-9">
        <HomeLink href={TOP_HREF} className="pointer-coarse:py-1">
          <Logo />
        </HomeLink>
        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {NAV_LINKS.map(({ label, href }) => (
            <HomeLink
              key={href}
              href={href}
              className="px-3 py-2 text-[0.9375rem] text-muted-foreground transition-colors hover:text-foreground"
            >
              {label}
            </HomeLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 md:gap-2">
          <HomeButtonLink href={SIGN_IN_LINK.href} variant="ghost" className="hidden md:flex">
            {SIGN_IN_LINK.label}
          </HomeButtonLink>
          <HomeButtonLink href={REGISTER_PATH}>Get Started</HomeButtonLink>
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}

// Not modal, so the page isn't scroll-locked when a section link is chosen.
function MobileMenu() {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" aria-label="Menu" className="-mr-2.5 size-11 md:hidden" />
        }
      >
        <Menu className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 p-1.5">
        {MOBILE_LINKS.map(({ label, href }) => (
          <DropdownMenuLinkItem
            key={href}
            closeOnClick
            className="px-3 py-2.5 text-base"
            render={<HomeLink href={href} />}
          >
            {label}
          </DropdownMenuLinkItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
