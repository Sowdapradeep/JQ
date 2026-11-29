"use client";

import { useEffect } from "react";
import { RotateCcwIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { PageHero } from "@/features/page/page-hero";
import { Button } from "@/ui/button";

/** A page failed to load: say so plainly (never the raw error) and offer a retry. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const copy = pages.error;

  return (
    <PageHero
      tone="brand"
      eyebrow={copy.eyebrow}
      headline={copy.headline}
      description={copy.text}
      className="min-h-[70svh]"
      actions={
        <Button size="lg" onClick={() => retry()} className="bg-[#121110] text-[#f4efe9] hover:bg-[#121110]/85">
          <RotateCcwIcon aria-hidden="true" /> {copy.retry}
        </Button>
      }
    />
  );
}
