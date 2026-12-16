import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ShieldCheck, ShieldX } from "lucide-react";
import { getPool, isDatabaseConfigured } from "@/lib/db";

export const metadata: Metadata = {
  title: "Verify Certificate - CSCosmos",
  description: "Verify a public CSCosmos learning certificate.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type CertificateRow = {
  id: string;
  title: string;
  completed_count: number;
  issued_at: Date | string;
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  let certificate: CertificateRow | undefined;
  let unavailable = false;

  if (!isDatabaseConfigured()) {
    unavailable = true;
  } else {
    try {
      const result = await getPool().query<CertificateRow>(
        `SELECT id, title, completed_count, issued_at
         FROM cscosmos_certificates
         WHERE id = $1`,
        [id]
      );
      certificate = result.rows[0];
    } catch (error) {
      console.error("[verify-certificate] lookup failed:", error);
      unavailable = true;
    }
  }

  if (unavailable) {
    return (
      <div className="py-12">
        <div className="page-container max-w-3xl space-y-4">
          <div className="rounded-xl border border-border bg-card/60 p-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldX className="h-4 w-4 text-amber-500" aria-hidden="true" />
              Verification unavailable
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Certificate verification is temporarily unavailable. Please try again later.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex text-xs font-semibold text-foreground underline underline-offset-4 hover:text-primary"
            >
              Back to CSCosmos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!certificate) {
    notFound();
  }

  const issuedDate = new Date(certificate.issued_at);
  const issued = Number.isNaN(issuedDate.getTime())
    ? "Unknown date"
    : issuedDate.toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
  const completedCount = Number(certificate.completed_count);

  return (
    <div className="py-12">
      <div className="page-container max-w-3xl space-y-6">
        <Link
          href="/progress"
          className="inline-flex text-sm text-muted-foreground hover:text-foreground print:hidden"
        >
          Back to progress
        </Link>

        <article className="rounded-2xl border-2 border-emerald-500/50 bg-card p-8 sm:p-10">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-500">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            Verified certificate
          </div>

          <h1 className="mt-6 text-3xl font-black tracking-tight text-foreground sm:text-4xl">
            {certificate.title}
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            This certificate was issued by CSCosmos for completing {completedCount} curated
            learning modules across computer science domains. Verification confirms that this
            certificate record exists in the CSCosmos registry; it is not a proctored exam.
          </p>

          <dl className="mt-8 grid gap-6 border-t border-border pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Issued
              </dt>
              <dd className="mt-1 font-medium text-foreground">{issued}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Topics completed
              </dt>
              <dd className="mt-1 font-medium text-foreground">{completedCount}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Verification ID
              </dt>
              <dd className="mt-1 break-all font-mono text-[11px] text-foreground">
                {certificate.id}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              Certificate record verified
            </span>
            <Link
              href={`/certificate/${certificate.id}`}
              className="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
            >
              View certificate
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
