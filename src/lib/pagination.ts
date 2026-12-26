export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;

export type PaginationParams = {
  page: number;
  pageSize: number;
  offset: number;
};

export type PaginationMeta = {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type PaginatedResult<T> = PaginationMeta & {
  rows: T[];
};

export function parsePagination(
  input: {
    page?: string | number | null;
    pageSize?: string | number | null;
    defaultPageSize?: number;
  } = {},
): PaginationParams {
  const defaultPageSize = Math.min(
    input.defaultPageSize ?? DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE,
  );
  const pageRaw =
    typeof input.page === "number"
      ? input.page
      : Number.parseInt(input.page ?? "", 10);
  const pageSizeRaw =
    typeof input.pageSize === "number"
      ? input.pageSize
      : Number.parseInt(input.pageSize ?? "", 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const pageSize =
    Number.isFinite(pageSizeRaw) && pageSizeRaw > 0
      ? Math.min(pageSizeRaw, MAX_PAGE_SIZE)
      : defaultPageSize;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function buildPaginationMeta(input: {
  total: number;
  page: number;
  pageSize: number;
}): PaginationMeta {
  const total = Math.max(0, input.total);
  const pageSize = Math.max(1, input.pageSize);
  return {
    total,
    page: input.page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function buildPageHref(input: {
  basePath: string;
  query?: Record<string, string | null | undefined>;
  page: number;
  pageSize?: number;
}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(input.query ?? {})) {
    if (value !== null && value !== undefined && value !== "") {
      search.set(key, value);
    }
  }
  if (input.pageSize && input.pageSize !== DEFAULT_PAGE_SIZE) {
    search.set("pageSize", String(input.pageSize));
  }
  if (input.page > 1) {
    search.set("page", String(input.page));
  }
  const query = search.toString();
  return `${input.basePath}${query ? `?${query}` : ""}`;
}
