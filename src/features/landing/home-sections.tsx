import Link from "next/link";
import { ArrowUpRightIcon, BadgeCheckIcon, EyeOffIcon, HandHeartIcon, MegaphoneIcon, PenLineIcon, ThumbsUpIcon, UsersRoundIcon } from "lucide-react";
import { landing, type Tone } from "@/config/landing";
import type { ProblemView } from "@/core/problems";
import type { LandingStats, UniverseGraph } from "@/core/universe";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/ui/accordion";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { T } from "@/i18n/t";
import { CountUp } from "./count-up";
import { HeroUniverse } from "./hero-universe";
import { Magnetic } from "./magnetic";
import { ProblemCarousel } from "./problem-carousel";
import { Reveal } from "./reveal";
import { SplitText, SplitWord } from "./split-text";
import { Ticker } from "./ticker";

const cssVars = (vars: Record<string, string>) => vars as React.CSSProperties;

/* ---------------------------------------------------------------------------- hero */

/**
 * Full-screen framed hero. Behind the words, the live Problem Universe turns slowly like a galaxy
 * under a violet glow; the headline rises in word by word, the circle draws itself, stickers pop.
 * As you scroll away the frame eases back.
 */
export function Hero({ graph }: { graph: UniverseGraph }) {
  const { hero } = landing;
  return (
    <section className="hero-recede relative m-2 flex h-[calc(100svh-1rem)] min-h-[520px] flex-col overflow-hidden rounded-[24px] bg-[#03040a] text-[#f4efe9] sm:m-3 sm:h-[calc(100svh-1.5rem)] sm:min-h-[640px] sm:rounded-[32px]">
      <HeroUniverse graph={graph} className="absolute inset-0 opacity-60" />
      {/* One strong centred glow (violet into vermilion), then a vignette so the words always read. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(42%_38%_at_50%_46%,rgba(124,92,255,0.45),transparent_70%),radial-gradient(30%_24%_at_58%_62%,rgba(239,87,43,0.22),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(75%_70%_at_50%_45%,transparent_35%,#03040a_100%)]" />


      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pt-16 text-center sm:px-5 sm:pt-20">
        <h1 className="display text-[clamp(1.95rem,8.5vw,5.5rem)] lowercase" aria-label={hero.label}>
          <SplitText text={hero.headline.plain} />
          <br />
          <SplitWord i={2} className="font-serif font-normal tracking-normal italic">
            {hero.headline.accent}
          </SplitWord>{" "}
          <span className="relative inline-block">
            <SplitWord i={3}>{hero.headline.circled}</SplitWord>
          </span>
        </h1>

        <p className="fade-up mt-5 max-w-xl text-[15px] leading-relaxed text-[#f4efe9]/70 sm:mt-8 sm:text-xl" style={cssVars({ "--fade-delay": "700ms" })}>
          <T>{hero.sub}</T>
        </p>

        <div className="fade-up mt-6 flex flex-wrap justify-center gap-2.5 sm:mt-9 sm:gap-3" style={cssVars({ "--fade-delay": "850ms" })}>
          <Magnetic>
            <Button asChild size="lg" variant="brand" className="h-11 px-5 text-sm shadow-[0_10px_40px_-10px_rgba(239,87,43,0.8)] sm:h-14 sm:px-8 sm:text-[17px]">
              <Link href={hero.primary.href}>
                <T>{hero.primary.label}</T> <ArrowUpRightIcon />
              </Link>
            </Button>
          </Magnetic>
          <Magnetic>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 border-white/20 bg-white/5 px-5 text-sm text-white backdrop-blur hover:bg-white/15 sm:h-14 sm:px-8 sm:text-[17px]"
            >
              <Link href={hero.secondary.href}>
                <T>{hero.secondary.label}</T>
              </Link>
            </Button>
          </Magnetic>
        </div>
      </div>

      <Ticker items={[...landing.ticker]} className="relative z-10 border-t border-white/10 text-[#f4efe9]/80" />
    </section>
  );
}

/* ---------------------------------------------------------------------------- I want to */

const PATH_ICON = { megaphone: MegaphoneIcon, "hand-heart": HandHeartIcon, users: UsersRoundIcon } as const;
const TONE_CLASS: Record<Tone, string> = { brand: "bg-brand text-brand-foreground", glow: "bg-glow text-white", ink: "bg-foreground text-background" };
const TILTS = ["md:-rotate-2", "md:rotate-1 md:translate-y-6", "md:-rotate-1"];

export function IWantTo() {
  const { iWantTo } = landing;
  return (
    <section className="overflow-hidden px-3.5 pt-14 pb-12 sm:px-6 sm:pt-28 sm:pb-24 lg:px-10 lg:pt-36">
      <Reveal>
        <h2 className="display text-center text-[clamp(1.75rem,7vw,5rem)] uppercase" aria-label={iWantTo.title}>
          <SplitText text={iWantTo.title} />
        </h2>
      </Reveal>
      <div className="mx-auto mt-8 grid max-w-6xl gap-4 sm:mt-14 sm:gap-5 md:grid-cols-3">
        {iWantTo.paths.map(({ href, title, who, icon, tone }, i) => {
          const Icon = PATH_ICON[icon];
          return (
            <Reveal key={href} delay={i * 110}>
              <Link
                href={href}
                className={cn(
                  "group relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-[22px] p-6 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.45)] transition-all duration-500 hover:-translate-y-2 hover:rotate-0 sm:min-h-[380px] sm:rounded-[28px] sm:p-8",
                  TONE_CLASS[tone],
                  TILTS[i % TILTS.length],
                )}
              >
                <Icon className="size-10 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-12 sm:size-14" strokeWidth={1.4} aria-hidden="true" />
                <div>
                  <h3 className="font-display text-[1.65rem] leading-[0.98] font-black tracking-tight sm:text-[2.4rem]">
                    <T>{title}</T>
                  </h3>
                  <p className="mt-2.5 max-w-[26ch] text-sm opacity-80 sm:mt-3 sm:text-[15px]">
                    <T>{who}</T>
                  </p>
                  <span className="mt-5 flex size-11 items-center justify-center rounded-full bg-signal text-signal-foreground transition-transform duration-500 group-hover:scale-110 group-hover:rotate-45 sm:mt-8 sm:size-16">
                    <ArrowUpRightIcon className="size-5 sm:size-7" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------- trending row */

export function TrendingRow({ problems }: { problems: ProblemView[] }) {
  const { trending } = landing;
  if (problems.length === 0) return null; // nothing active this week: skip the section entirely
  return (
    <section className="overflow-hidden pt-16 pb-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <Reveal>
          <h2 className="display text-[clamp(2.25rem,4.4vw,4rem)] lowercase" aria-label={trending.label}>
            <SplitText text={trending.title.plain} />
            <br />
            <SplitWord i={3} className="font-serif font-normal tracking-normal text-brand italic">
              {trending.title.accent}
            </SplitWord>{" "}
            <SplitWord i={4}>{trending.title.end}</SplitWord>
          </h2>
        </Reveal>
        <Reveal delay={150} className="max-w-xs">
          <p className="text-[15px] leading-relaxed text-muted-foreground">{trending.sub}</p>
          <Link
            href={trending.link.href}
            className="mt-3 inline-flex items-center gap-1.5 font-medium underline decoration-brand/50 underline-offset-4 hover:decoration-brand"
          >
            {trending.link.label} <ArrowUpRightIcon className="size-4" />
          </Link>
        </Reveal>
      </div>
      <Reveal delay={200}>
        <ProblemCarousel problems={problems} />
      </Reveal>
    </section>
  );
}

/* ---------------------------------------------------------------------------- statement */

/** A loud, always-dark band: the why, plus live numbers from the community. */
export function Statement({ stats: landingStats }: { stats: LandingStats }) {
  const { statement } = landing;
  const stats = [
    { value: landingStats.problems, label: statement.stats.problems },
    { value: landingStats.facing, label: statement.stats.facing },
    { value: landingStats.clans, label: statement.stats.clans },
  ];
  return (
    <section className="relative mx-2 overflow-hidden rounded-[24px] bg-[#141414] px-5 py-12 text-[#f4f2f2] sm:mx-3 sm:rounded-[32px] sm:px-10 sm:py-20 lg:px-16 lg:py-28 dark:ring-1 dark:ring-white/10">
      <Reveal>
        <h2 className="display max-w-6xl text-[clamp(1.65rem,6.5vw,4.5rem)] text-[#ef572b] uppercase" aria-label={statement.title}>
          <SplitText text={statement.title} />
        </h2>
      </Reveal>
      <div className="mt-8 grid gap-8 sm:mt-14 sm:gap-12 lg:grid-cols-[1fr_auto] lg:items-end">
        <Reveal delay={100}>
          <p className="max-w-xl text-[15px] leading-relaxed text-[#f4f2f2]/80 sm:text-lg">
            <T>{statement.body}</T>
          </p>
        </Reveal>
        <dl className="grid grid-cols-3 gap-3 sm:gap-14">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={150 + i * 90} className="flex flex-col-reverse">
              <dt className="mt-1.5 font-mono text-[10px] tracking-[0.1em] text-[#f4f2f2]/60 uppercase sm:mt-2 sm:text-[11px] sm:tracking-[0.12em]">
                <T>{s.label}</T>
              </dt>
              <dd className="display text-[clamp(1.5rem,6vw,3.75rem)] text-white tabular-nums">
                <CountUp value={s.value} />
              </dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------- how it works ("services") */

/** Big numbered rows; hovering one wipes the brand colour across it (Social Fixation style). */
export function HowItWorks() {
  const { howItWorks } = landing;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-28 pb-12 sm:px-6 lg:px-8">
      <Reveal className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h2 className="display text-[clamp(2.25rem,4.4vw,4rem)] lowercase" aria-label={howItWorks.label}>
          <SplitText text={howItWorks.title.plain} />{" "}
          <SplitWord i={1} className="font-serif font-normal tracking-normal text-brand italic">
            {howItWorks.title.accent}
          </SplitWord>{" "}
          <SplitText text={howItWorks.title.end} start={2} />
        </h2>
        <p className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">{howItWorks.eyebrow}</p>
      </Reveal>
      <ol className="mt-12 border-t border-foreground/15">
        {howItWorks.steps.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 80} className="group relative overflow-hidden border-b border-foreground/15">
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-bottom scale-y-0 bg-brand transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:scale-y-100"
              />
              <div className="relative grid gap-3 py-8 transition-colors duration-500 group-hover:text-white sm:grid-cols-[6rem_1fr_1.2fr] sm:items-center sm:gap-8 sm:py-10">
                <span className="font-mono text-sm tracking-widest opacity-60">0{i + 1}</span>
                <h3 className="display text-[clamp(1.75rem,3vw,2.75rem)] lowercase">{step.title}</h3>
                <p className="max-w-md text-[17px] leading-relaxed opacity-75">{step.body}</p>
              </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

/* ---------------------------------------------------------------------------- trust */

const TRUST_ICONS = [BadgeCheckIcon, PenLineIcon, EyeOffIcon, ThumbsUpIcon];

export function Trust() {
  const { trust } = landing;
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="trust-title">
      <Reveal>
        <h2 id="trust-title" className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
          <T>{trust.title}</T>
        </h2>
      </Reveal>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {trust.items.map((item, i) => {
          const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
          return (
            <Reveal
              as="li"
              key={item.title}
              delay={i * 80}
              className="h-full rounded-[24px] border border-foreground/10 bg-card p-6 shadow-[0_1px_0_rgba(0,0,0,0.04),0_12px_32px_-20px_rgba(0,0,0,0.3)]"
            >
                <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-xl font-extrabold tracking-tight">
                  <T>{item.title}</T>
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  <T>{item.body}</T>
                </p>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------------------------- FAQ */

export function Faq() {
  const { faq } = landing;
  return (
    <section className="mx-2 rounded-[24px] bg-glow px-5 py-12 text-white sm:mx-3 sm:rounded-[32px] sm:px-10 sm:py-20 lg:px-16 lg:py-24">
      <div className="mx-auto grid max-w-6xl gap-8 sm:gap-12 lg:grid-cols-[1fr_1.6fr]">
        <Reveal>
          <h2 className="display text-[clamp(1.75rem,6.5vw,3.75rem)] lowercase lg:sticky lg:top-28" aria-label={faq.label}>
            <SplitText text={faq.title.plain} />
            <br />
            <SplitWord i={1} className="font-serif font-normal tracking-normal italic">
              {faq.title.accent}
            </SplitWord>
          </h2>
        </Reveal>
        <Reveal delay={120}>
          <Accordion type="single" collapsible className="border-t border-current/15">
            {faq.items.map((item, i) => (
              <AccordionItem key={item.q} value={`q${i}`}>
                <AccordionTrigger>
                  <T>{item.q}</T>
                </AccordionTrigger>
                <AccordionContent>
                  <T>{item.a}</T>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------- closing CTA */

export function FinalCta() {
  const { finalCta } = landing;
  return (
    <section className="relative overflow-hidden px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-28 sm:pb-20">
      <Reveal>
        <h2 className="display text-[clamp(1.85rem,7.2vw,5.5rem)] lowercase" aria-label={finalCta.label}>
          <SplitText text={finalCta.title.plain} />{" "}
          <SplitWord i={2} className="font-serif font-normal tracking-normal text-brand italic">
            {finalCta.title.accent}
          </SplitWord>
        </h2>
      </Reveal>
      <Reveal delay={200} className="mt-7 flex justify-center sm:mt-10">
        <Magnetic strength={0.2}>
          <Link
            href={finalCta.button.href}
            className="group inline-flex items-center gap-3 rounded-full bg-signal py-2 pr-2 pl-5 font-display text-base font-extrabold text-signal-foreground shadow-[0_20px_50px_-20px_rgba(255,214,10,0.9)] transition-transform hover:scale-[1.03] sm:gap-4 sm:py-3 sm:pr-3 sm:pl-8 sm:text-xl"
          >
            <T>{finalCta.button.label}</T>
            <span className="flex size-9 items-center justify-center rounded-full bg-[#121110] text-signal transition-transform duration-300 group-hover:rotate-45 sm:size-12">
              <ArrowUpRightIcon className="size-4 sm:size-5" aria-hidden="true" />
            </span>
          </Link>
        </Magnetic>
      </Reveal>
    </section>
  );
}
