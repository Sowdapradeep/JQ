import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { PageHero } from "@/features/page/page-hero";
import { buttonVariants } from "@/ui/button";

/** Shown for unknown URLs and for Problems, Clans or Rooms that don't exist (or aren't yours). */
export function NotFoundContent() {
  const copy = pages.notFound;
  return (
    <PageHero
      tone="night"
      eyebrow={copy.eyebrow}
      headline={copy.headline}
      className="min-h-[70svh]"
      description={
        <>
          <p className="font-display text-2xl font-extrabold tracking-tight text-[#f4efe9]">{copy.text}</p>
          <p className="mt-2">{copy.body}</p>
        </>
      }
      actions={
        <Link href="/" className={buttonVariants({ variant: "signal", size: "lg" })}>
          {copy.back} <ArrowUpRightIcon aria-hidden="true" />
        </Link>
      }
      sticker={{ kind: "smiley" }}
    />
  );
}
