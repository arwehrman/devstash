// One page of a list, with what the page header and the pagination controls need.
export interface PaginatedResult<T> {
  entries: T[];
  total: number;
  page: number;
  pageCount: number;
}
