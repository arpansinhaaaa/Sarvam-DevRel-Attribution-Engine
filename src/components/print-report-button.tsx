"use client";

import Link from "next/link";
import { buttonPrimary, buttonSecondary } from "@/components/ui";

/**
 * Toolbar for the print-friendly report. The Download PDF button opens the
 * browser print dialog, where the user can save the page as a PDF.
 */
export default function PrintReportToolbar() {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-card">
      <div>
        <p className="text-sm font-semibold text-ink">Print-ready report</p>
        <p className="text-xs text-ink-muted">
          Use Download PDF and choose Save as PDF in the print dialog.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/app/reports" className={buttonSecondary}>
          Back to reports
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className={buttonPrimary}
        >
          Download PDF
        </button>
      </div>
    </div>
  );
}
