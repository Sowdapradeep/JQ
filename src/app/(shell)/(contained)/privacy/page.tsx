import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, Panel } from "@/features/page/page-body";
import { PageHero } from "@/features/page/page-hero";

export const metadata: Metadata = { title: "Privacy", description: "What Connectify keeps about you, what is public, and your choices." };

/**
 * Privacy in plain words, describing what Connectify actually does today.
 * Before launch: have a lawyer review it and fill in the contact details.
 */
export default function Page() {
  return (
    <>
      <PageHero tone="night" size="md" eyebrow="Your data" title="Privacy" description="What Connectify keeps about you, what is public, and your choices." />
      <PageBody narrow>
        <Panel as="div" className="grid gap-8 text-[16px] leading-relaxed">
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">What we keep</h2>
            <p>Your name, picture and email from Google or GitHub when you sign in. Your email is never shown to other people.</p>
            <p>What you post: problems, the stories you add when you say “I face this too”, comments, solutions, Clans you create or join, messages and files in Clan Rooms, and Treasure Hunt work.</p>
            <p>Your skills and interests, the people and tags you follow, and your notification settings.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">What is public</h2>
            <p>Problems are public, with your name: anyone can read them, and so can search engines. So are the names of people who say they face a problem, comments, solutions and Clan names.</p>
            <p>Clan Rooms are private: only members see their chat, tasks and files.</p>
            <p>Locations are cities or countries, never addresses. Don’t write anyone’s full name, phone number, address or health details in a problem.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">Cookies and your device</h2>
            <p>A sign-in cookie keeps you signed in. A “Problems in” cookie remembers the place you chose. Your device also remembers your colour theme, whether you’ve seen the intro this visit, and a draft of a problem you’re writing.</p>
            <p>We don’t use advertising or tracking cookies.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">Automated help</h2>
            <p>To find similar problems and to flag spam or abuse for a person to review, the text of public posts may be processed by AI services. Nothing is removed automatically.</p>
          </section>
          <section className="grid gap-3">
            <h2 className="font-display text-xl font-bold">Your choices</h2>
            <p>You can edit or delete your problems and comments, undo “I face this too”, leave Clans and switch notifications off. To delete your account, contact the team.</p>
            <p>Connectify is for people aged 13 and over. If you are under 18, please use it with a parent’s or teacher’s knowledge and never share personal details.</p>
          </section>
          <p className="text-sm text-muted-foreground">
            Questions? Write to the Connectify team (contact address to be added before launch). See also{" "}
            <Link href="/terms" className="underline underline-offset-4">the Terms</Link>.
          </p>
        </Panel>
      </PageBody>
    </>
  );
}
