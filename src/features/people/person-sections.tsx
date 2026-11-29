import Link from "next/link";
import type { Person } from "@/core/clans";
import type { ProblemView } from "@/core/problems";
import { Avatar } from "@/app/(shell)/(contained)/clans/avatar";
import { Reveal } from "@/features/landing/reveal";
import { SectionHeading } from "@/features/page/page-body";
import { ProblemCard } from "@/features/problems/problem-card";

/** A titled list of Problem cards with an empty line when there are none. */
export function ProblemSection({ id, title, problems, empty }: { id: string; title: string; problems: ProblemView[]; empty: string }) {
  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id}>
        {title} <span className="text-muted-foreground">{problems.length}</span>
      </SectionHeading>
      {problems.length === 0 ? (
        <p className="mt-4 text-[15px] text-muted-foreground">{empty}</p>
      ) : (
        <div className="mt-6 grid gap-5">
          {problems.map((p, i) => (
            <Reveal key={p.id} delay={Math.min(i, 4) * 60}>
              <ProblemCard problem={p} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

/** A compact list of people, each linking to their profile. */
export function PeopleList({ id, title, people, empty }: { id: string; title: string; people: Person[]; empty: string }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
        {title} · {people.length}
      </h2>
      {people.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul aria-label={title} className="mt-3 flex flex-wrap gap-2">
          {people.map((p) => (
            <li key={p.id}>
              <Link href={`/people/${p.id}`} className="flex items-center gap-2 rounded-full bg-muted/70 py-1 pr-3.5 pl-1 text-sm font-medium hover:bg-muted">
                <Avatar name={p.name} url={p.avatarUrl} size="sm" />
                {p.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Followed tags as chips linking to each tag's page. */
export function TagChips({ id, title, tags, empty }: { id: string; title: string; tags: string[]; empty: string }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
        {title} · {tags.length}
      </h2>
      {tags.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul aria-label={title} className="mt-3 flex flex-wrap gap-2">
          {tags.map((t) => (
            <li key={t}>
              <Link href={`/tags/${t}`} className="inline-flex rounded-full bg-glow px-3.5 py-1.5 font-mono text-xs text-white hover:brightness-110">
                #{t}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
