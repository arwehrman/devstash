import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getPageHref, getPageNumbers, PAGE_ELLIPSIS } from "@/lib/pagination";

interface PaginationProps {
  basePath: string;
  page: number;
  pageCount: number;
}

// Numbered page links with previous and next. Hidden when everything fits on one page.
export function Pagination({ basePath, page, pageCount }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination">
      <ul className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1">
        <li>
          <StepLink
            label="Previous page"
            href={page > 1 ? getPageHref(basePath, page - 1) : null}
          >
            <ChevronLeft />
            <span className="hidden sm:inline">Previous</span>
          </StepLink>
        </li>
        {getPageNumbers(page, pageCount).map((entry, index) => (
          <li key={entry === PAGE_ELLIPSIS ? `ellipsis-${index}` : entry}>
            {entry === PAGE_ELLIPSIS ? (
              <span className="relative flex size-8 items-center justify-center text-muted-foreground">
                <span aria-hidden>…</span>
                <span className="sr-only">More pages</span>
              </span>
            ) : (
              <Link
                href={getPageHref(basePath, entry)}
                aria-label={`Page ${entry}`}
                aria-current={entry === page ? "page" : undefined}
                className={buttonVariants({
                  variant: entry === page ? "outline" : "ghost",
                  className: "min-w-8 px-1.5",
                })}
              >
                {entry}
              </Link>
            )}
          </li>
        ))}
        <li>
          <StepLink
            label="Next page"
            href={page < pageCount ? getPageHref(basePath, page + 1) : null}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight />
          </StepLink>
        </li>
      </ul>
    </nav>
  );
}

interface StepLinkProps {
  label: string;
  // Null when there's no such page.
  href: string | null;
  children: React.ReactNode;
}

function StepLink({ label, href, children }: StepLinkProps) {
  if (!href) {
    return (
      <span
        role="link"
        aria-label={label}
        aria-disabled="true"
        className={buttonVariants({
          variant: "ghost",
          className: "pointer-events-none px-2 opacity-50 sm:px-2.5",
        })}
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      className={buttonVariants({ variant: "ghost", className: "px-2 sm:px-2.5" })}
    >
      {children}
    </Link>
  );
}
