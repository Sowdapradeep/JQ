import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheckIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { PageBody } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";
import { requireUser } from "@/server/auth";
import { buttonVariants } from "@/ui/button";
import { EmptyState } from "@/ui/layout";
import { PreciousForm } from "../hunt-forms";

export const metadata: Metadata = { title: "Post a Precious Problem" };

async function SignedInForm() {
  const user = await requireUser("/treasure-hunt/new");
  if (!user.verifiedAt) {
    return (
      <EmptyState
        icon={<BadgeCheckIcon />}
        title={pages.hunt.onlyVerified}
        description="Companies, NGOs and known people can ask the Connectify team to verify their account."
        action={
          <Link href="/treasure-hunt" className={buttonVariants({ variant: "outline" })}>
            Back to the Treasure Hunt
          </Link>
        }
      />
    );
  }
  return <PreciousForm />;
}

export default function NewPreciousPage() {
  const copy = pages.hunt;
  return (
    <>
      <PageHero tone="gold" backdropImage="/images/hero-treasure.jpg" size="md" eyebrow={copy.eyebrow} headline={copy.newHeadline} description={copy.newDescription} />
      <PageBody narrow>
        <p className="mb-6 rounded-2xl bg-accent px-5 py-4 text-[15px] text-accent-foreground">{copy.paymentNote}</p>
        <Suspense fallback={<div className="h-[560px] animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <SignedInForm />
        </Suspense>
      </PageBody>
    </>
  );
}
