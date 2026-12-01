/**
 * Every word on the landing page that isn't community data lives here: one typed source of truth,
 * and the English dictionary for the landing page. Data (problems, numbers, the universe) comes
 * from src/core; this file is only product copy.
 *
 * Rules for editing: claims must stay true to what the product actually does today. Testimonials,
 * client logos and blog posts are deliberately absent until real ones exist.
 */

export type Tone = "brand" | "glow" | "ink";

export const landing = {
  hero: {
    headline: { plain: "real problems,", accent: "solved", circled: "together." },
    label: "Real problems, solved together.",
    sub: "Post what gets in your way. Find everyone who faces it too. Team up and fix it for good.",
    primary: { href: "/problems/new", label: "Share your problem" },
    secondary: { href: "/universe", label: "Explore the universe" },
    sticker: "me too!",
  },

  ticker: ["Post a problem", "I face this too", "Get validated", "Form a Clan", "Open a Room", "Ship a solution", "Become a Survivor"],

  iWantTo: {
    title: "I want to",
    paths: [
      { href: "/problems/new", title: "Share a problem", who: "For anyone stuck with something that shouldn't be this hard", icon: "megaphone", tone: "brand" },
      { href: "/trending", title: "Help solve one", who: "For makers, students, experts and the endlessly curious", icon: "hand-heart", tone: "glow" },
      { href: "/clans", title: "Build with a Clan", who: "For teams, campuses and communities who'd rather fix it together", icon: "users", tone: "ink" },
    ] satisfies { href: string; title: string; who: string; icon: "megaphone" | "hand-heart" | "users"; tone: Tone }[],
  },

  trending: {
    title: { plain: "we wanna fix", accent: "what bugs", end: "you." },
    label: "We wanna fix what bugs you.",
    sub: "The problems the community is most active on this week. Drag through them, then jump in.",
    link: { href: "/trending", label: "See everything trending" },
  },

  statement: {
    title: "Problems deserve more than a post.",
    body: "On most networks a problem is a post that scrolls away. Here it gathers everyone who faces it, proves how real it is, and turns into a room full of people building the fix.",
    stats: { problems: "Problems shared", facing: "“I face this too”", clans: "Clans on the case" },
  },

  /** "Services" for a community: what happens to a problem here, step by step. */
  howItWorks: {
    eyebrow: "How it works",
    title: { plain: "from", accent: "ugh", end: "to fixed." },
    label: "From ugh to fixed.",
    steps: [
      { title: "Post it", body: "Say who has the problem, how often it hits, how bad it is and what people do today." },
      { title: "Prove it", body: "Others click “I face this too” and tell their story. Enough people and stories make it Validated." },
      { title: "Team up", body: "Clans open a private Room for the problem with live chat, shared files and a task board." },
      { title: "Fix it", body: "Coming next: propose solutions, and the people who actually face the problem star the ones that work." },
    ],
  },

  /** Promises that are true of the product today. */
  trust: {
    title: "Built to be trusted",
    items: [
      { title: "Real people only", body: "Everyone signs in with Google or GitHub. No anonymous drive-bys." },
      { title: "Your name, your words", body: "Problems always show who posted them, and only you can edit or delete yours." },
      { title: "Private where it matters", body: "Clan Rooms, their chat, files and tasks are visible to members only." },
      { title: "No likes, no ads", body: "“I face this too” is the only vote. It counts shared pain, not popularity." },
    ],
  },

  faq: {
    title: { plain: "questions,", accent: "answered" },
    label: "Questions, answered.",
    items: [
      {
        q: "What counts as a problem?",
        a: "Anything real that gets in the way of you or people like you: at work, college, home or in your neighbourhood. Describe who faces it, how often, and what people do about it today.",
      },
      {
        q: "What does “I face this too” do?",
        a: "It says you have the same problem, and you can add your own experience. It's how the community shows a problem is shared by many people, not just one.",
      },
      {
        q: "When does a problem become Validated?",
        a: "When enough different people face it and some of them have written their experience. The exact numbers are on the How it works page and may be tuned as the community grows.",
      },
      {
        q: "What is a Clan?",
        a: "A group of people who solve problems together. The Owner approves who joins and opens a private Room for each problem the Clan takes on, with chat, files and a task board.",
      },
      {
        q: "Is my problem public?",
        a: "Yes. Every problem is public with your name on it, so people can find it, confirm it and contact the real person. Clan Rooms are the private part.",
      },
      {
        q: "Does it cost anything?",
        a: "No. Posting, joining in and forming Clans are free.",
      },
    ],
  },

  latest: { title: "Latest problems", sub: "Fresh from the community. Recognise one? Say you face it too.", empty: "No problems yet. Be the first to post one." },

  finalCta: { title: { plain: "got a", accent: "problem?" }, label: "Got a problem?", button: { href: "/problems/new", label: "Share it with the world" } },

  footer: {
    tagline: "Real problems, solved together.",
    columns: [
      { title: "Explore", links: [{ label: "Latest", href: "/#latest" }, { label: "Trending", href: "/trending" }, { label: "Validated", href: "/validated" }, { label: "Universe", href: "/universe" }, { label: "Pulse (live)", href: "/pulse" }] },
      { title: "Together", links: [{ label: "Clans", href: "/clans" }, { label: "Start a Clan", href: "/clans/new" }, { label: "How it works", href: "/methodology" }] },
      { title: "You", links: [{ label: "Your profile", href: "/profile" }, { label: "Settings", href: "/settings" }, { label: "Privacy", href: "/privacy" }, { label: "Terms", href: "/terms" }] },
    ],
    legal: "Connectify (working name) · JackQural",
  },
} as const;
