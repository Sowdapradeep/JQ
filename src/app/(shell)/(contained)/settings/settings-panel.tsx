"use client";

import Link from "next/link";
import { MoonIcon, SunIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { Panel, SectionHeading } from "@/features/page/page-body";
import { setTheme } from "@/features/shell/theme-toggle";
import { buttonVariants } from "@/ui/button";

/** Appearance (light/dark) and shortcuts to the profile. */
export function SettingsPanel() {
  const copy = pages.settings;
  const themes = [
    { id: "light" as const, icon: SunIcon, swatch: "bg-[#f2ede7] text-[#121110]", ...copy.themes.light },
    { id: "dark" as const, icon: MoonIcon, swatch: "bg-[#0e0d0c] text-[#f4efe9]", ...copy.themes.dark },
  ];

  return (
    <>
      <Panel aria-labelledby="appearance-heading">
        <SectionHeading id="appearance-heading">{copy.appearanceTitle}</SectionHeading>
        <p className="mt-2 text-[15px] text-muted-foreground">{copy.appearanceBody}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {themes.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`group flex cursor-pointer flex-col justify-between gap-10 rounded-[24px] p-6 text-left ring-1 ring-foreground/10 transition-all hover:-translate-y-1 hover:ring-2 hover:ring-brand ${t.swatch}`}
              >
                <Icon className="size-7 transition-transform duration-500 group-hover:rotate-45" aria-hidden="true" />
                <span>
                  <span className="block font-display text-2xl font-black tracking-tight">{t.name}</span>
                  <span className="mt-1 block text-sm opacity-70">{t.body}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel aria-labelledby="profile-heading">
        <SectionHeading id="profile-heading">{copy.profileTitle}</SectionHeading>
        <p className="mt-2 text-[15px] text-muted-foreground">{copy.profileBody}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/profile/edit" className={buttonVariants({ variant: "brand" })}>
            {copy.editPicks}
          </Link>
          <Link href="/profile" className={buttonVariants({ variant: "outline" })}>
            {copy.openProfile}
          </Link>
        </div>
      </Panel>
    </>
  );
}
