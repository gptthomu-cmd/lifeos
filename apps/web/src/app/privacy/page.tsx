import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | THOMU Life OS",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <Link href="/" className="text-xs font-medium text-accent-cyan">
          ← Back to THOMU Life OS
        </Link>
        <h1 className="text-2xl font-bold">Privacy Policy</h1>
        <p className="text-sm text-text-secondary">
          THOMU Life OS is designed as a private-first personal and business operating system.
          Private workspace records, financial ledgers, uploaded documents, and author-private
          journal entries are isolated per authenticated workspace and are never shared publicly.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-text-secondary">
          <li>Authentication relies on salted scrypt password hashes and HttpOnly session cookies.</li>
          <li>Private journal entries are excluded from AI Gateway context retrieval.</li>
          <li>Banking passwords, UPI PINs, and payment credentials are never stored.</li>
        </ul>
      </div>
    </div>
  );
}
