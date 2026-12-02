/**
 * Product copy for every page outside the landing page: hero headlines, descriptions, empty states
 * and helper text. One typed source of truth (and the English dictionary for these pages); data
 * comes from src/core. Numbers that are community rules (thresholds, windows) are passed in, never
 * written here, so the words always match the rules.
 *
 * Headlines are `{ plain, accent }`: `plain` rises in word by word, `accent` is set in the italic
 * serif. `label` is the plain sentence screen readers and search engines get.
 */

export type HeroTone = "night" | "brand" | "clan" | "glow" | "signal" | "emerald" | "gold";

export type Headline = { plain: string; accent: string; label: string };

export const pages = {
  feedRail: {
    howTitle: "How it works",
    how: ["Someone posts a problem they face.", "Others click “I face this too” and share their story.", "Enough people and stories make it Validated."],
    rulesLink: "Read the rules",
    solveTitle: "Solve it together",
    solveBody: "Form a Clan to open private Rooms with chat, files and a task board for each problem.",
    clansLink: "Browse Clans",
    universeLink: "Explore the Universe",
    emptyBody: "Problems shared here are public, so anyone can find them and say they face them too.",
    emptyAction: "Post the first problem",
    older: "Older problems",
  },

  problems: {
    eyebrow: "Problems",
    headline: { plain: "shared", accent: "problems.", label: "Shared problems" } satisfies Headline,
    description: "Every problem posted by the community. Switch between Latest, Trending, Validated, or For you.",
    post: "Post a problem",
  },

  feed: {
    eyebrow: "Feed",
    headline: { plain: "community", accent: "feed.", label: "Community feed" } satisfies Headline,
    description: "Problems shared live as posts — see who faces them, react, comment, and jump in to solve together.",
    composerPrompt: "Notice a real-world problem worth fixing?",
    composerAction: "Share a problem",
    empty: "No posts in the feed yet. Be the first to share a problem.",
  },

  trending: {
    eyebrow: (days: number) => `Last ${days} days`,
    headline: { plain: "trending", accent: "right now.", label: "Trending right now" } satisfies Headline,
    description: (days: number) => `What the community is most active on in the last ${days} days. Newer activity counts for more.`,
    empty: (days: number) => `Nothing is trending yet. Problems people face in the last ${days} days show up here.`,
    sticker: "hot!",
  },

  validated: {
    eyebrow: "Validated",
    headline: { plain: "proven", accent: "real.", label: "Validated problems, proven real" } satisfies Headline,
    description: "Problems the community has confirmed are real and shared by many people.",
    empty: "No Validated problems yet.",
  },

  clans: {
    eyebrow: "Clans",
    headline: { plain: "find your", accent: "clan.", label: "Find your Clan" } satisfies Headline,
    description: "Groups of people who solve Problems together. Every Clan gets private Rooms with live chat, a task board and shared files.",
    create: "Create a Clan",
    searchLabel: "Search Clans",
    searchPlaceholder: "Search Clans by name or what they do",
    searchButton: "Search",
    clearSearch: "Clear search",
    results: (n: number, q: string) => `${n} ${n === 1 ? "Clan matches" : "Clans match"} “${q}”`,
    noMatchTitle: (q: string) => `No Clans match “${q}”.`,
    noMatchBody: "Try other words, or start a Clan for it yourself.",
    emptyTitle: "No Clans yet. Start the first one.",
    emptyBody: "A Clan is a circle of people who open private Problem Rooms with live chat, tasks and files.",
    open: "Open",
  },

  clan: {
    eyebrow: "Clan",
    signIn: "Sign in to request to join",
    owner: "You own this Clan.",
    member: "You're a Member.",
    pending: "Request sent. The Owner will decide.",
    roomsTitle: "Rooms",
    roomsBody: "Only members can see Rooms. The Owner opens a Room for a Problem from that Problem's page.",
    roomKinds: { general: "General chat", problem: "Problem Room" },
    requestsTitle: "Join requests",
    membersTitle: "Members",
    noMembers: "No Members yet besides the Owner.",
  },

  newClan: {
    eyebrow: "New Clan",
    headline: { plain: "start a", accent: "clan.", label: "Create a Clan" } satisfies Headline,
    description: "You become its Owner. People ask to join, and you decide who gets in.",
  },

  problem: {
    eyebrow: "Problem",
    breadcrumb: "Problems",
    edit: "Edit problem",
    who: "Who experiences it",
    workaround: "What people do about it today",
    noWorkaround: "Nothing yet.",
    attachments: "Screenshots, documents and links",
    manageAttachments: "Add or remove attachments",
    noAttachments: "No screenshots, documents or links yet.",
    meterTitle: "On the way to Validated",
    meterPeople: "People who face it",
    meterStories: "Written experiences",
    meterDone: "Validated by the community",
    signInToFace: "Sign in to say you face this too",
    ownPost: "You posted this problem, so others say whether they face it.",
    signInToComment: "Sign in to comment",
    finishSetup: "Finish setting up your profile to join in",
    clansTitle: "Clans working on this",
    noClans: "No Clan has picked this up yet.",
    openRoom: "Open the Room",
    workingOn: "is working on this",
    yourClans: "Your Clans",
    solutionsTitle: (n: number) => (n === 1 ? "1 solution" : `${n} solutions`),
    solutionsEmpty: "No solutions yet. Fixed it? Tell everyone how.",
    proposeTitle: "Propose a solution",
    proposeHint: "Describe a finished fix: what you did, what it cost, and how others can repeat it.",
    proposeLinks: "Links (optional, https://, one per line)",
    proposeClan: "Propose for",
    proposeJustMe: "Just me",
    proposeButton: "Propose solution",
    signInToPropose: "Sign in to propose a solution",
    starredSurvivor: "Starred Survivor",
    survivor: "Survivor",
    forClan: (name: string) => `for ${name}`,
    stars: (faced: number, normal: number) => `${faced} faced · ${normal} others`,
    star: "Star",
    starred: "Starred",
    starHint: "Your star counts as “faced” if you face this problem.",
    cantStar: "You or your Clan proposed this",
    addFile: "Attach a file",
    deleteSolution: "Delete",
    survivorsTitle: "Survivors",
    survivorsEmpty: "Nobody has proposed a solution yet.",
    survivorSolutions: (n: number) => (n === 1 ? "1 solution" : `${n} solutions`),
    relatedTitle: "Related problems",
    relatedEmpty: "Nothing similar yet. Related problems appear as more people post.",
    match: (score: number) => `${Math.round(score * 100)}% match`,
  },

  newProblem: {
    eyebrow: "New problem",
    headline: { plain: "what's bugging", accent: "you?", label: "Post a problem" } satisfies Headline,
    description: "Say who faces it, how often it happens and what people do today, so others can confirm it and help.",
    tipsTitle: "A post that gets help",
    tips: [
      { title: "Name it plainly", body: "One line anyone understands: “Night buses skip our stop”, not “Transport issue”." },
      { title: "Say who it hurts", body: "Students, shop owners, parents of toddlers… the more specific, the faster others recognise it." },
      { title: "Show the workaround", body: "What people do today tells solvers what “better” has to beat." },
    ],
  },

  duplicates: {
    title: "Is it one of these?",
    body: "These look similar. If one is your problem, open it and say “I face this too”, so its count grows instead of splitting.",
    open: "Open",
    facing: (n: number) => (n === 1 ? "1 person faces this" : `${n} people face this`),
  },

  search: {
    eyebrow: "Search",
    headline: { plain: "find", accent: "anything.", label: "Search" } satisfies Headline,
    description: "Problems, Clans and people. Problems match by meaning as well as exact words.",
    placeholder: "Try “bus late”, “water tanker”, a Clan or a name",
    button: "Search",
    problems: "Problems",
    clans: "Clans",
    people: "People",
    meaningOnly: "Similar meaning",
    none: (q: string) => `Nothing matches “${q}” yet.`,
    noneBody: "Try fewer or different words, or post it as a new problem.",
    start: "Type at least two letters.",
  },

  editProblem: {
    eyebrow: "Edit",
    headline: { plain: "polish your", accent: "problem.", label: "Edit problem" } satisfies Headline,
    back: "Back to the problem",
    dangerTitle: "Delete this problem",
    dangerBody: "Permanently remove this problem and its attachments.",
  },

  signIn: {
    eyebrow: "Welcome back",
    headline: { plain: "come on", accent: "in.", label: "Sign in to Connectify" } satisfies Headline,
    description: "Sign in to say you face a problem too, share your experience and build with a Clan.",
    cardTitle: "Sign in",
    cardBody: "Use the account you already have. We only read your name and picture.",
  },

  welcome: {
    eyebrow: "Onboarding",
    headline: { plain: "welcome to", accent: "connectify.", label: "Welcome to Connectify" } satisfies Headline,
    description: "Set up your profile before entering the workspace. Required fields are marked with *; everything else can be updated anytime in Profile.",
  },

  profile: {
    eyebrow: "Member",
    signOut: "Sign out",
    picksTitle: "Skills and interests",
    edit: "Edit",
    none: "none yet",
    clansTitle: "Your Clans",
    noClans: "You're not in a Clan yet.",
    findClan: "Find one or start your own.",
  },

  person: {
    eyebrow: "Member",
    follow: "Follow",
    following: "Following",
    unfollow: "Unfollow",
    followers: (n: number) => (n === 1 ? "1 follower" : `${n} followers`),
    followingCount: (n: number) => `${n} following`,
    posted: "Problems posted",
    noPosted: "No problems posted yet.",
    faces: "Problems they face",
    noFaces: "Hasn't said “I face this too” yet.",
    clans: "Clans",
    noClans: "Not in a Clan yet.",
    followersTitle: "Followers",
    followingTitle: "Following",
    tagsTitle: "Tags followed",
    nobody: "Nobody yet.",
    signInToFollow: "Sign in to follow",
  },

  tag: {
    eyebrow: "Tag",
    follow: "Follow tag",
    following: "Following tag",
    description: (n: number) => (n === 1 ? "1 problem with this tag." : `${n} problems with this tag.`),
    followHint: "Follow it to see new problems with this tag first in your For-you feed.",
  },

  forYou: {
    eyebrow: "For you",
    headline: { plain: "picked", accent: "for you.", label: "For you" } satisfies Headline,
    description: "Problems from people and tags you follow first, then ones that match your skills and interests.",
    signedOut: "Sign in to get a feed picked for you.",
    signIn: "Sign in",
    empty: "Nothing new for you yet. Follow people and tags to fill this feed.",
    reasons: { following: "You follow the author", tag: "A tag you follow", interest: "Matches your interests", skill: "Matches your skills" },
  },

  profileEdit: {
    eyebrow: "Profile",
    headline: { plain: "edit your", accent: "profile.", label: "Edit your profile" } satisfies Headline,
    description: "Update any required or optional detail anytime — identity, location, skills, domains, experience, projects, education, and links.",
  },

  settings: {
    eyebrow: "Settings",
    headline: { plain: "make it", accent: "yours.", label: "Settings" } satisfies Headline,
    description: "How Connectify looks for you, your profile, and the rules the community runs on.",
    appearanceTitle: "Appearance",
    appearanceBody: "Saved on this device.",
    themes: { light: { name: "Light", body: "Cream paper, warm ink" }, dark: { name: "Dark", body: "Warm black, soft light" } },
    profileTitle: "Your profile",
    profileBody: "Your skills and interests shape the Problems you see.",
    editPicks: "Edit skills & interests",
    openProfile: "Open my profile",
    rulesTitle: "Community rules",
    rulesBody: "The same numbers the app uses to decide Validated and Trending.",
    rules: {
      people: "People needed for Validated",
      stories: "Written experiences needed",
      contribution: "Trending points per “I face this too”",
      room: "Trending points per Room opened",
    },
  },

  methodology: {
    glossaryTitle: "Words we use",
    /** Plain-word meanings of the app's own words (Day 2 feature round, F6). */
    glossary: [
      { term: "I face this too", meaning: "Your way of saying “this happens to me as well”. It adds you to the people counted on the problem." },
      { term: "Open", meaning: "A problem nobody is working on yet. Anyone can say they face it, or propose a solution." },
      { term: "Being solved", meaning: "A Clan has opened a Room and is working on the problem." },
      { term: "Solved", meaning: "A solution has been starred both by people who face the problem and by others in the community (the exact numbers are in the rules above)." },
      { term: "Validated", meaning: "Enough people face the problem and enough of them wrote what happened, so it is proven real." },
      { term: "Clan", meaning: "A team of people who work on problems together." },
      { term: "Room", meaning: "A Clan's private space for one problem, with chat, a task board and shared files." },
      { term: "Survivor", meaning: "Someone whose proposed solution people who face the problem have starred." },
      { term: "Starred Survivor", meaning: "A solution with enough stars from people who face the problem and from others; the problem then counts as solved." },
      { term: "Treasure Hunt", meaning: "Paid problems posted by verified companies, NGOs and known people." },
      { term: "Precious Problem", meaning: "One paid problem in the Treasure Hunt. The reward is paid outside Connectify." },
      { term: "Treasury", meaning: "A person's or Clan's record of accepted Treasure Hunt work and solved problems." },
      { term: "Universe", meaning: "A map of how all problems, tags, people and Clans connect, as a network or on the Earth." },
    ],
    eyebrow: "The rules",
    headline: { plain: "how it", accent: "works.", label: "How Connectify works" } satisfies Headline,
    description: "How one person's problem becomes a validated, shared problem, and then a Clan's project.",
    rules: (s: { people: number; stories: number; days: number; contribution: number; room: number }) => [
      {
        title: "Post it",
        body: "Every problem says who experiences it, how often, how badly, and what people do about it today. Problems are public and findable by tag.",
        metric: "Public by default",
        href: "/problems/new",
        cta: "Share a problem",
      },
      {
        title: "Prove it",
        body: `A problem is Validated once at least ${s.people} people besides the author say “I face this too”, and at least ${s.stories} of them write down what happened to them.`,
        metric: `${s.people} people · ${s.stories} written experiences`,
        href: "/validated",
        cta: "See Validated problems",
      },
      {
        title: "Rank it",
        body: `Trending counts activity from the last ${s.days} days. Newer activity counts for more, so what's hurting people now rises first.`,
        metric: `+${s.contribution} per person · +${s.room} per Room`,
        href: "/trending",
        cta: "See what's trending",
      },
      {
        title: "Team up",
        body: "People form Clans. A Clan's Owner opens a private Room for a problem, with live chat, a task board and shared files, and the problem shows as Being solved.",
        metric: "One Room per problem per Clan",
        href: "/clans",
        cta: "Explore Clans",
      },
    ],
  },

  room: {
    eyebrow: "Room",
    live: "Live",
    openProblem: "Open the Problem",
    proposeSolution: "Propose a solution",
    tabs: { chat: "Chat", tasks: "Tasks", files: "Files" },
    noMessages: "No messages yet. Say hello.",
    messagePlaceholder: "Write a message…",
    send: "Send",
    shareFile: "Share a file",
    noFiles: "No files yet.",
    noFilesBody: "Upload notes, photos or documents everyone in this Room can open.",
  },

  hunt: {
    eyebrow: "Treasure Hunt",
    headline: { plain: "paid work,", accent: "real fixes.", label: "Treasure Hunt" } satisfies Headline,
    description: "Precious Problems from verified companies, NGOs and known people. Apply, get assigned, deliver, get paid.",
    paymentNote: "The reward is paid by the poster outside Connectify. Connectify never handles the money.",
    post: "Post a Precious Problem",
    onlyVerified: "Only verified accounts can post Precious Problems.",
    empty: "No Precious Problems yet.",
    emptyBody: "Paid work from verified organisations will appear here.",
    status: { open: "Open for applications", assigned: "Assigned", submitted: "Work submitted", completed: "Completed" },
    applications: (n: number) => (n === 1 ? "1 application" : `${n} applications`),
    newHeadline: { plain: "post a", accent: "precious problem.", label: "Post a Precious Problem" } satisfies Headline,
    newDescription: "Describe the work, the reward and what “done” looks like. You'll choose one person or Clan to do it.",
  },

  notFound: {
    eyebrow: "404",
    headline: { plain: "lost in", accent: "space.", label: "Page not found" } satisfies Headline,
    text: "This page could not be found.",
    body: "It may have been removed, or you may not have access to it.",
    back: "Back to Discover",
  },

  error: {
    eyebrow: "Error",
    headline: { plain: "that didn't", accent: "work.", label: "Something went wrong" } satisfies Headline,
    text: "We couldn't load this page. Please try again.",
    retry: "Try again",
  },
} as const;
