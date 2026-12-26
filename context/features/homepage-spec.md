# Homepage

## Overview

Turn the mockup in `prototypes/homepage/` into the real app homepage at `/`, replacing the current redirect in `src/app/page.tsx`. Match the mockup's layout, copy, colors and animations. Leave the prototype files as they are.

## Requirements

- Public page at `/`, no sign-in needed
- Signed-in users are redirected to `/dashboard`, using `getCurrentUser()` like the `(auth)` layout does
- Build every section from the mockup: nav, hero, features, AI, pricing, closing call to action, footer
- Set the page title and description from the mockup with `metadata`
- Responsive like the mockup: stacked hero with the arrow pointing down, single column grids and a nav menu on mobile

## Components

Put components in `src/components/homepage/`. `page.tsx` only checks the user and puts the sections together.

**Server components:** `HeroSection`, `DashboardPreview`, `FeaturesSection`, `AiSection`, `PricingSection`, `CtaSection`, `HomeFooter`

**Client components** (only the interactive parts):

- `HomeNav`: more opaque on scroll, mobile menu
- `ChaosIcons`: the `requestAnimationFrame` animation (drift, bounce, move away from the mouse)
- `PricingPlans`: monthly/yearly toggle and the plan cards it changes
- `FadeIn`: wrapper that fades its children in on scroll; the sections passed to it stay server components

## Links

| Button / link                                            | Goes to            |
| -------------------------------------------------------- | ------------------ |
| Logo                                                     | `#top`             |
| Features, See Features                                   | `#features`        |
| AI (footer)                                              | `#ai`              |
| Pricing                                                  | `#pricing`         |
| Sign In                                                  | `/sign-in`         |
| Get Started, Get Started Free, Create account (footer)   | `/register`        |
| Get Pro                                                  | `/register` for now, until Stripe checkout exists |
| Forgot password (footer)                                 | `/forgot-password` |

- Use `next/link` for app routes, and real links styled with `buttonVariants` rather than buttons with click handlers
- Section links must not leave headings hidden behind the fixed nav
- The mobile menu closes after choosing a link

## Styling

- Tailwind v4 and the existing theme tokens; don't copy `styles.css` over
- Use shadcn components where they fit (Button styles, Badge, Card, Kbd, Sheet or DropdownMenu for the mobile menu)
- Keyframes and any new theme values go in `globals.css`
- Use the Geist fonts already loaded in the root layout, not Google Fonts links
- Use `lucide-react` icons. Keep the Notion, GitHub, Slack and VS Code logos as small inline SVG components, since they aren't Lucide icons
- Item type colors must match the app (as in the mockup), not the palette in `homepage-mockup-spec.md`

## Clean and DRY

- Keep features, AI checklist, plans and footer links in typed arrays and map over them
- Define links used in more than one place once
- Share repeated pieces, such as the logo (also in the `(auth)` layout), section headings and check lists
- Reuse existing helpers such as `getItemTypeIcon` and `ItemTypeIcon` where they fit
- Move the animation math into `src/lib/` as pure functions, with unit tests

## Accessibility

- With reduced motion, the chaos icons, arrow and fades hold still and all content is visible
- Stop the animation when it's off screen, and clean up listeners, observers and frames on unmount
- Keep the mockup's skip link, labels and keyboard support (pricing toggle, Escape closes the menu)

## Out of Scope

- Stripe checkout and new features advertised on the page (AI, custom types, export, plan limits)

## References

- `prototypes/homepage/` (`index.html`, `styles.css`, `script.js`)
- `context/features/homepage-mockup-spec.md`
