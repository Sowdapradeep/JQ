"use client";

import { useState } from "react";
import { PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import {
  COMMON_LANGUAGES,
  PROFILE_LIMITS,
  type EducationItem,
  type WorkExperienceItem,
  type WorkedProjectItem,
} from "@/core/profile-rules";
import { Button } from "@/ui/button";
import { Input, Textarea } from "@/ui/input";
import { cn } from "@/ui/cn";

export function LanguagesField({
  initial,
  error,
}: {
  initial: string[];
  error?: string;
}) {
  const [selected, setSelected] = useState<string[]>(initial);
  const [custom, setCustom] = useState("");

  function toggle(lang: string) {
    setSelected((prev) => {
      const exists = prev.some((l) => l.toLowerCase() === lang.toLowerCase());
      if (exists) return prev.filter((l) => l.toLowerCase() !== lang.toLowerCase());
      if (prev.length >= PROFILE_LIMITS.languages.max) return prev;
      return [...prev, lang];
    });
  }

  function addCustom() {
    const clean = custom.trim().replace(/\s+/g, " ");
    if (!clean) return;
    if (!selected.some((l) => l.toLowerCase() === clean.toLowerCase()) && selected.length < PROFILE_LIMITS.languages.max) {
      setSelected((prev) => [...prev, clean]);
    }
    setCustom("");
  }

  return (
    <fieldset className="grid gap-3">
      <legend className="font-display text-lg font-extrabold tracking-tight">
        Languages <span className="text-brand">*</span>
      </legend>
      <p className="text-sm text-muted-foreground">Pick at least 1 language you communicate in.</p>
      <input type="hidden" name="languagesJson" value={JSON.stringify(selected)} />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Languages">
        {COMMON_LANGUAGES.map((lang) => {
          const active = selected.some((l) => l.toLowerCase() === lang.toLowerCase());
          return (
            <button
              key={lang}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(lang)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                active
                  ? "border-brand bg-brand/15 font-semibold text-foreground"
                  : "border-foreground/15 bg-background/60 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {lang}
            </button>
          );
        })}
      </div>

      {selected.filter((l) => !COMMON_LANGUAGES.some((c) => c.toLowerCase() === l.toLowerCase())).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected
            .filter((l) => !COMMON_LANGUAGES.some((c) => c.toLowerCase() === l.toLowerCase()))
            .map((lang) => (
              <span
                key={lang}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand bg-brand/15 px-3 py-1 text-sm font-medium"
              >
                {lang}
                <button
                  type="button"
                  onClick={() => toggle(lang)}
                  aria-label={`Remove ${lang}`}
                  className="rounded-full p-0.5 hover:bg-black/10"
                >
                  <XIcon className="size-3.5" />
                </button>
              </span>
            ))}
        </div>
      )}

      <div className="flex gap-2">
        <Input
          type="text"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder="Add another language (e.g. Odia, Swahili)"
          aria-label="Add another language"
          className="h-10"
        />
        <Button type="button" variant="outline" size="sm" onClick={addCustom} className="h-10 px-4">
          <PlusIcon className="size-4" /> Add
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function WorkExperienceList({ initial, error }: { initial: WorkExperienceItem[]; error?: string }) {
  const [items, setItems] = useState<WorkExperienceItem[]>(initial);

  function update(index: number, patch: Partial<WorkExperienceItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  return (
    <div className="grid gap-3">
      <input type="hidden" name="pastWorkExperienceJson" value={JSON.stringify(items)} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Past Work Experience</span>
        {items.length < PROFILE_LIMITS.workExperience.maxItems && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setItems((prev) => [...prev, { role: "", company: "", duration: "" }])}
          >
            <PlusIcon className="size-4" /> Add role
          </Button>
        )}
      </div>
      {items.length === 0 && <p className="text-xs text-muted-foreground">No past roles added yet.</p>}
      {items.map((item, i) => (
        <div key={i} className="grid gap-2.5 rounded-2xl border border-foreground/10 bg-background/50 p-3.5 sm:grid-cols-[1fr_1fr_0.8fr_auto]">
          <Input
            placeholder="Role (e.g. Product Engineer)"
            aria-label={`Experience ${i + 1} role`}
            value={item.role}
            onChange={(e) => update(i, { role: e.target.value })}
            className="h-10"
          />
          <Input
            placeholder="Company / Organization"
            aria-label={`Experience ${i + 1} company`}
            value={item.company}
            onChange={(e) => update(i, { company: e.target.value })}
            className="h-10"
          />
          <Input
            placeholder="Duration (e.g. 2021–2024)"
            aria-label={`Experience ${i + 1} duration`}
            value={item.duration}
            onChange={(e) => update(i, { duration: e.target.value })}
            className="h-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove experience ${i + 1}`}
            onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))}
          >
            <Trash2Icon className="size-4 text-muted-foreground" />
          </Button>
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function WorkedProjectsList({ initial, error }: { initial: WorkedProjectItem[]; error?: string }) {
  const [items, setItems] = useState<WorkedProjectItem[]>(initial);

  function update(index: number, patch: Partial<WorkedProjectItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  return (
    <div className="grid gap-3">
      <input type="hidden" name="workedOnProjectsJson" value={JSON.stringify(items)} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Worked-On Projects</span>
        {items.length < PROFILE_LIMITS.workedProjects.maxItems && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setItems((prev) => [...prev, { title: "", description: "", link: "" }])}
          >
            <PlusIcon className="size-4" /> Add project
          </Button>
        )}
      </div>
      {items.length === 0 && <p className="text-xs text-muted-foreground">No worked-on projects added yet.</p>}
      {items.map((item, i) => (
        <div key={i} className="grid gap-2.5 rounded-2xl border border-foreground/10 bg-background/50 p-3.5">
          <div className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
            <Input
              placeholder="Project title"
              aria-label={`Project ${i + 1} title`}
              value={item.title}
              onChange={(e) => update(i, { title: e.target.value })}
              className="h-10"
            />
            <Input
              type="url"
              placeholder="Link (https://...)"
              aria-label={`Project ${i + 1} link`}
              value={item.link}
              onChange={(e) => update(i, { link: e.target.value })}
              className="h-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove project ${i + 1}`}
              onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))}
            >
              <Trash2Icon className="size-4 text-muted-foreground" />
            </Button>
          </div>
          <Textarea
            placeholder="Short description of what you built or solved"
            aria-label={`Project ${i + 1} description`}
            value={item.description}
            onChange={(e) => update(i, { description: e.target.value })}
            className="min-h-20"
          />
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function EducationList({ initial, error }: { initial: EducationItem[]; error?: string }) {
  const [items, setItems] = useState<EducationItem[]>(initial);

  function update(index: number, patch: Partial<EducationItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  return (
    <div className="grid gap-3">
      <input type="hidden" name="educationJson" value={JSON.stringify(items)} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Education / Qualification</span>
        {items.length < PROFILE_LIMITS.education.maxItems && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setItems((prev) => [...prev, { degree: "", institution: "", year: "" }])}
          >
            <PlusIcon className="size-4" /> Add education
          </Button>
        )}
      </div>
      {items.length === 0 && <p className="text-xs text-muted-foreground">No qualifications added yet.</p>}
      {items.map((item, i) => (
        <div key={i} className="grid gap-2.5 rounded-2xl border border-foreground/10 bg-background/50 p-3.5 sm:grid-cols-[1fr_1fr_0.6fr_auto]">
          <Input
            placeholder="Degree / Qualification"
            aria-label={`Education ${i + 1} degree`}
            value={item.degree}
            onChange={(e) => update(i, { degree: e.target.value })}
            className="h-10"
          />
          <Input
            placeholder="Institution"
            aria-label={`Education ${i + 1} institution`}
            value={item.institution}
            onChange={(e) => update(i, { institution: e.target.value })}
            className="h-10"
          />
          <Input
            placeholder="Year (e.g. 2022)"
            aria-label={`Education ${i + 1} year`}
            value={item.year}
            onChange={(e) => update(i, { year: e.target.value })}
            className="h-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove education ${i + 1}`}
            onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))}
          >
            <Trash2Icon className="size-4 text-muted-foreground" />
          </Button>
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
