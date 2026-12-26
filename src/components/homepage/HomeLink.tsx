import Link from "next/link";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { buttonVariants } from "@/components/ui/button";

type HomeLinkProps = React.ComponentProps<"a"> & { href: string };

// Section links are plain anchors, so the browser handles the smooth scrolling.
export function HomeLink({ href, ...props }: HomeLinkProps) {
  return href.startsWith("#") ? <a href={href} {...props} /> : <Link href={href} {...props} />;
}

interface HomeButtonLinkProps extends HomeLinkProps {
  variant?: VariantProps<typeof buttonVariants>["variant"];
  size?: "default" | "large";
}

// A link that looks like a button, in the homepage's bigger sizes.
export function HomeButtonLink({
  variant,
  size = "default",
  className,
  ...props
}: HomeButtonLinkProps) {
  return (
    <HomeLink
      className={cn(
        buttonVariants({ variant }),
        size === "large" ? "h-12 px-5.5 text-base" : "h-10 px-4 text-[0.9375rem]",
        className,
      )}
      {...props}
    />
  );
}
