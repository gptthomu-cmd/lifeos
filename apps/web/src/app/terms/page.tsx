import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | THOMU Life OS",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <Link href="/" className="text-xs font-medium text-accent-cyan">
          ← Back to THOMU Life OS
        </Link>
        <h1 className="text-2xl font-bold">Terms of Service</h1>
        <p className="text-sm text-text-secondary">
          THOMU Life OS is provided as a personal and business productivity platform. Financial
          summaries, AI CFO commentary, and Future Simulator scenarios are informational tools only
          and do not constitute certified financial, tax, or legal advice.
        </p>
      </div>
    </div>
  );
}
