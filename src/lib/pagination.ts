export const ITEMS_PER_PAGE = 21;
export const COLLECTIONS_PER_PAGE = 21;
export const DASHBOARD_COLLECTIONS_LIMIT = 6;
export const DASHBOARD_RECENT_ITEMS_LIMIT = 10;

export const PAGE_ELLIPSIS = "ellipsis";

// Reads the ?page= value. Anything that isn't a positive whole number counts as page 1.
export function parsePageParam(value: string | string[] | undefined): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

// Turns a requested page into a database range. A page past the end becomes the last page.
export function getPageRange(total: number, requestedPage: number, perPage: number) {
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  return { page, pageCount, skip: (page - 1) * perPage, take: perPage };
}

// The first, last, current and neighboring pages, with an ellipsis for each longer gap:
// 1 … 4 5 6 … 12. A gap of a single page shows that page instead.
export function getPageNumbers(
  page: number,
  pageCount: number
): (number | typeof PAGE_ELLIPSIS)[] {
  const shown = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((number) => number >= 1 && number <= pageCount)
    .sort((a, b) => a - b);

  return shown.flatMap((number, index) => {
    const gap = index === 0 ? 0 : number - shown[index - 1]! - 1;
    if (gap === 0) return [number];
    return [gap === 1 ? number - 1 : PAGE_ELLIPSIS, number];
  });
}

// Page 1 is the plain path, so it has a single URL.
export function getPageHref(basePath: string, page: number) {
  return page === 1 ? basePath : `${basePath}?page=${page}`;
}
