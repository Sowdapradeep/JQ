import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { adminSettings, SETTING_LABELS } from "@/core/admin";
import { Panel, PageBody } from "@/features/page/page-body";
import { heroChip, PageHero } from "@/features/page/page-hero";
import { requireAdmin } from "@/server/auth";
import { getDb } from "@/server/db";
import { SettingField } from "../admin-controls";

export const metadata: Metadata = { title: "Admin settings", robots: { index: false } };

async function SettingsList() {
  const admin = await requireAdmin("/admin/settings");
  const settings = await adminSettings(await getDb(), admin.id);
  if ("ok" in settings) return null;
  // Known settings first in a fixed order, then any extra Trending weights added later.
  const keys = [...Object.keys(SETTING_LABELS), ...Object.keys(settings).filter((k) => !(k in SETTING_LABELS))];
  return (
    <Panel>
      {keys.map((key) => {
        const value = settings[key as keyof typeof settings];
        if (value === undefined) return null;
        const meta = SETTING_LABELS[key] ?? { label: key.replace(/_/g, " "), help: "" };
        return <SettingField key={key} settingKey={key} label={meta.label} help={meta.help} value={value} />;
      })}
    </Panel>
  );
}

export default function AdminSettingsPage() {
  return (
    <>
      <PageHero
        tone="signal"
        size="md"
        top={
          <Link href="/admin" className={heroChip}>
            <ArrowLeftIcon className="size-3.5" aria-hidden="true" /> Admin
          </Link>
        }
        eyebrow="Admin"
        headline={{ plain: "tune the", accent: "rules.", label: "Admin settings" }}
        description="Thresholds and weights the app uses to decide Validated, Starred Survivor, Trending and related problems. Changes apply at once."
      />
      <PageBody narrow>
        <Suspense fallback={<div className="h-96 animate-skeleton rounded-[28px] bg-muted" aria-hidden="true" />}>
          <SettingsList />
        </Suspense>
      </PageBody>
    </>
  );
}
