import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheckIcon, FlagIcon, SearchIcon, SlidersHorizontalIcon } from "lucide-react";
import { findPeople } from "@/core/admin";
import { Panel, PageBody, SectionHeading } from "@/features/page/page-body";
import { PageHero, PageHeroSkeleton } from "@/features/page/page-hero";
import { requireAdmin } from "@/server/auth";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { Input } from "@/ui/input";
import { VerifyToggle } from "./admin-controls";
import { InvitesPanel, PickListsPanel } from "./admin-lists";
import { unsuspendAction } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

async function People({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const admin = await requireAdmin("/admin");
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const people = await findPeople(await getDb(), admin.id, query);
  if (!Array.isArray(people)) return null;
  return (
    <div className="grid gap-8">
    <Panel aria-labelledby="people-heading">
      <SectionHeading id="people-heading">Accounts</SectionHeading>
      <p className="mt-2 text-[15px] text-muted-foreground">
        Verify companies, NGOs and known people. Only verified accounts can post Precious Problems with rewards.
      </p>
      <form action="/admin" role="search" className="mt-5 flex gap-2">
        <label htmlFor="admin-q" className="sr-only">
          Find people
        </label>
        <Input id="admin-q" name="q" type="search" defaultValue={query} placeholder="Name or email" className="h-11" />
        <button className={buttonVariants({ size: "sm" })}>
          <SearchIcon aria-hidden="true" /> Find
        </button>
      </form>
      <ul aria-label="Accounts" className="mt-5 grid gap-2">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-muted/60 px-4 py-3">
            <span className="min-w-0 flex-1">
              <Link href={`/people/${p.id}`} className="font-semibold hover:text-brand">
                {p.name}
              </Link>
              {p.verified && <BadgeCheckIcon className="ml-1.5 inline size-4 text-glow" aria-label="Verified" />}
              <span className="block truncate font-mono text-[11px] text-muted-foreground">
                {p.email ?? "no email"} · {p.role}
                {p.suspended ? " · suspended" : ""}
              </span>
            </span>
            {p.suspended && (
              <form action={unsuspendAction.bind(null, p.id)}>
                <button className={buttonVariants({ variant: "outline", size: "sm" })}>Lift suspension</button>
              </form>
            )}
            <VerifyToggle userId={p.id} verified={p.verified} />
          </li>
        ))}
      </ul>
    </Panel>
    <InvitesPanel adminId={admin.id} />
    <PickListsPanel />
    </div>
  );
}

/** The header is rendered only after the admin check, so nobody else sees it, even briefly. */
async function AdminHero() {
  await requireAdmin("/admin");
  return (
      <PageHero
        tone="night"
        size="md"
        eyebrow="Admin"
        headline={{ plain: "keep it", accent: "honest.", label: "Admin" }}
        description="The moderation queue, account verification, and the rules the app runs on."
        actions={
          <>
            <Link href="/admin/reports" className={buttonVariants({ variant: "signal" })}>
              <FlagIcon aria-hidden="true" /> Moderation queue
            </Link>
            <Link href="/admin/settings" className={buttonVariants({ variant: "outline" }) + " border-white/20 bg-white/5 text-white hover:bg-white/15"}>
              <SlidersHorizontalIcon aria-hidden="true" /> Settings
            </Link>
          </>
        }
      />
  );
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <Suspense fallback={<PageHeroSkeleton size="md" />}>
        <AdminHero />
      </Suspense>
      <PageBody narrow>
        <Suspense fallback={<div className="h-96 animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <People searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
