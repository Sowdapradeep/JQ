import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { PageBody } from "@/features/page/page-body";
import { heroChip, PageHero } from "@/features/page/page-hero";
import { requireUser } from "@/server/auth";
import { createClanAction } from "../actions";
import { ClanForm } from "../clan-form";

export const metadata: Metadata = { title: "Create a Clan" };

async function SignedInForm() {
  await requireUser("/clans/new");
  return <ClanForm action={createClanAction} />;
}

export default function NewClanPage() {
  const copy = pages.newClan;
  return (
    <>
      <PageHero
        tone="glow"
        size="md"
        top={
          <Link href="/clans" className={heroChip}>
            <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> Clans
          </Link>
        }
        eyebrow={copy.eyebrow}
        headline={copy.headline}
        description={copy.description}
        sticker={{ kind: "sparkle" }}
      />
      <PageBody narrow>
        <Suspense fallback={<div className="h-[460px] animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <SignedInForm />
        </Suspense>
      </PageBody>
    </>
  );
}
