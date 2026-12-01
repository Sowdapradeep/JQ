import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, Panel } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";

export const metadata: Metadata = { title: "Terms", description: "The rules for using Connectify, in plain words." };

/**
 * Terms in plain words, describing what Connectify actually does today.
 * Before launch: have a lawyer review it and fill in the contact details.
 */
export default function Page() {
  return (
    <>
      <PageHero tone="night" size="md" eyebrow="The deal" title="Terms" description="The rules for using Connectify, in plain words." />
      <PageBody narrow>
        <Panel as="div" className="grid gap-8 text-[16px] leading-relaxed">
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">Using Connectify</h2>
            <p>Connectify is a place to share real problems, show that others face them, and solve them together. Be honest, respectful and helpful.</p>
            <p>You must be at least 13 years old. If you are under 18, use it with a parent’s or teacher’s knowledge.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">What you post</h2>
            <p>You are responsible for what you post. Post real problems you or people you know face. Don’t post other people’s private information, hate, harassment, spam, or anything illegal.</p>
            <p>Problems, comments and solutions are public. By posting, you allow Connectify to show them on the site.</p>
            <p>Anyone can report a post or a person. The team reviews reports and may hide posts, warn people, or suspend accounts.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">Clans and Rooms</h2>
            <p>A Clan’s Owner decides who joins. Rooms are private to members; members are responsible for what they share there.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">Treasure Hunt</h2>
            <p>Only verified companies, NGOs and known people can post Precious Problems. Rewards are agreed and paid between the poster and the person who does the work, outside Connectify. Connectify never handles the money and isn’t a party to that agreement.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">Changes</h2>
            <p>Connectify is in development. Features may change, and these terms may be updated; the page will say when.</p>
          </section>
          <p className="text-sm text-muted-foreground">
            Questions? Write to the Connectify team (contact address to be added before launch). See also{" "}
            <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>.
          </p>
        </Panel>
      </PageBody>
    </>
  );
}
