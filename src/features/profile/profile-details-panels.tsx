import Link from "next/link";
import { BriefcaseIcon, ExternalLinkIcon, FolderGit2Icon, GlobeIcon, GraduationCapIcon, LanguagesIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import type { EducationItem, WorkExperienceItem, WorkedProjectItem } from "@/core/profile-rules";
import { Panel } from "@/features/page/page-body";
import { cn } from "@/ui/cn";

export type PublicProfileDetails = {
  profession: string | null;
  organization: string | null;
  city: string | null;
  country: string | null;
  languages: string[];
  yearsOfExperience: number | null;
  pastWorkExperience: WorkExperienceItem[];
  workedOnProjects: WorkedProjectItem[];
  education: EducationItem[];
  githubUrl: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
};

export function PrivateContactPanel({
  username,
  email,
  phoneNumber,
  phoneNumberAlt,
  address,
  city,
  country,
  dateOfBirth,
}: {
  username: string | null;
  email: string | null;
  phoneNumber: string | null;
  phoneNumberAlt: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  dateOfBirth: string | null;
}) {
  return (
    <Panel as="section" aria-labelledby="profile-contact" className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="profile-contact" className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          Identity &amp; Contact (private)
        </h2>
      </div>
      <dl className="grid gap-2.5 text-sm">
        <div className="flex items-start justify-between gap-3">
          <dt className="text-muted-foreground">Handle</dt>
          <dd className="font-mono font-medium">{username ? `@${username}` : "Not set"}</dd>
        </div>
        <div className="flex items-start justify-between gap-3">
          <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MailIcon className="size-3.5" /> Email
          </dt>
          <dd className="truncate font-medium">{email || "—"}</dd>
        </div>
        <div className="flex items-start justify-between gap-3">
          <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
            <PhoneIcon className="size-3.5" /> Phone
          </dt>
          <dd className="font-medium">{phoneNumber || "—"}</dd>
        </div>
        {phoneNumberAlt && (
          <div className="flex items-start justify-between gap-3">
            <dt className="text-muted-foreground">Secondary phone</dt>
            <dd className="font-medium">{phoneNumberAlt}</dd>
          </div>
        )}
        <div className="flex items-start justify-between gap-3">
          <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="size-3.5" /> Location
          </dt>
          <dd className="text-right font-medium">
            {[address, city, country].filter(Boolean).join(", ") || "—"}
          </dd>
        </div>
        {dateOfBirth && (
          <div className="flex items-start justify-between gap-3">
            <dt className="text-muted-foreground">Date of birth</dt>
            <dd className="font-medium">{dateOfBirth}</dd>
          </div>
        )}
      </dl>
    </Panel>
  );
}

export function ProfileCareerPanels({
  details,
  editHref,
}: {
  details: PublicProfileDetails;
  editHref?: string;
}) {
  const hasLinks = Boolean(details.githubUrl || details.linkedinUrl || details.portfolioUrl);
  const hasAnyBackground =
    Boolean(details.profession || details.organization || details.yearsOfExperience !== null || hasLinks) ||
    details.languages.length > 0 ||
    details.pastWorkExperience.length > 0 ||
    details.workedOnProjects.length > 0 ||
    details.education.length > 0;

  if (!hasAnyBackground && !editHref) return null;

  return (
    <Panel as="section" aria-labelledby="profile-background" className="grid gap-6">
      <div className="flex items-center justify-between gap-2">
        <h2 id="profile-background" className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          Background &amp; Links
        </h2>
        {editHref && (
          <Link href={editHref} className="text-xs font-medium text-brand hover:underline">
            Edit
          </Link>
        )}
      </div>

      <div className="grid gap-2 text-sm">
        {(details.profession || details.organization) && (
          <p className="font-medium">
            {details.profession}
            {details.profession && details.organization ? " · " : ""}
            {details.organization}
          </p>
        )}
        {details.yearsOfExperience !== null && (
          <p className="text-muted-foreground">
            {details.yearsOfExperience} {details.yearsOfExperience === 1 ? "year" : "years"} of experience
          </p>
        )}
        {(details.city || details.country) && (
          <p className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="size-3.5" />
            {[details.city, details.country].filter(Boolean).join(", ")}
          </p>
        )}
      </div>

      {details.languages.length > 0 && (
        <div className="grid gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            <LanguagesIcon className="size-3.5" /> Languages
          </p>
          <ul aria-label="Languages" className="flex flex-wrap gap-1.5">
            {details.languages.map((lang) => (
              <li key={lang} className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                {lang}
              </li>
            ))}
          </ul>
        </div>
      )}

      {details.pastWorkExperience.length > 0 && (
        <div className="grid gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            <BriefcaseIcon className="size-3.5" /> Work Experience
          </p>
          <ul className="grid gap-2 text-sm">
            {details.pastWorkExperience.map((item, i) => (
              <li key={i} className="rounded-xl bg-muted/50 px-3 py-2">
                <p className="font-medium">{item.role}</p>
                <p className="text-xs text-muted-foreground">
                  {item.company}
                  {item.duration ? ` · ${item.duration}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {details.workedOnProjects.length > 0 && (
        <div className="grid gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            <FolderGit2Icon className="size-3.5" /> Worked-On Projects
          </p>
          <ul className="grid gap-2 text-sm">
            {details.workedOnProjects.map((proj, i) => (
              <li key={i} className="rounded-xl bg-muted/50 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{proj.title}</p>
                  {proj.link && (
                    <a
                      href={proj.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
                    >
                      Open <ExternalLinkIcon className="size-3" />
                    </a>
                  )}
                </div>
                {proj.description && <p className="mt-1 text-xs text-muted-foreground">{proj.description}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {details.education.length > 0 && (
        <div className="grid gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            <GraduationCapIcon className="size-3.5" /> Education
          </p>
          <ul className="grid gap-2 text-sm">
            {details.education.map((edu, i) => (
              <li key={i} className="rounded-xl bg-muted/50 px-3 py-2">
                <p className="font-medium">{edu.degree}</p>
                <p className="text-xs text-muted-foreground">
                  {edu.institution}
                  {edu.year ? ` · ${edu.year}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasLinks && (
        <div className="grid gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            <GlobeIcon className="size-3.5" /> Links
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "GitHub", href: details.githubUrl },
              { label: "LinkedIn", href: details.linkedinUrl },
              { label: "Portfolio", href: details.portfolioUrl },
            ]
              .filter((l): l is { label: string; href: string } => Boolean(l.href))
              .map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn("inline-flex items-center gap-1 rounded-full border border-foreground/15 px-3 py-1 text-xs font-medium hover:bg-muted")}
                >
                  {l.label} <ExternalLinkIcon className="size-3" />
                </a>
              ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
