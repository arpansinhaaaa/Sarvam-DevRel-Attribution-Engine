import Link from "next/link";
import { buttonSecondary } from "@/components/ui";

export default function Pagination({
  page,
  totalPages,
  total,
  buildHref,
}: {
  page: number;
  totalPages: number;
  total: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link href={buildHref(page - 1)} className={buttonSecondary}>
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted">
        Page {page} of {totalPages} ({total} total)
      </span>
      {page < totalPages ? (
        <Link href={buildHref(page + 1)} className={buttonSecondary}>
          Next
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
