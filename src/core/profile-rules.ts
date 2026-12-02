/**
 * Profile & onboarding rules, shared by the core and browser forms. No database imports here.
 */

export type WorkExperienceItem = {
  role: string;
  company: string;
  duration: string;
};

export type WorkedProjectItem = {
  title: string;
  description: string;
  link: string;
};

export type EducationItem = {
  degree: string;
  institution: string;
  year: string;
};

export const PROFILE_LIMITS = {
  name: { min: 2, max: 80 },
  username: { min: 3, max: 24 },
  phone: { min: 7, max: 24 },
  email: { max: 160 },
  address: { min: 4, max: 200 },
  city: { min: 2, max: 80 },
  country: { min: 2, max: 80 },
  profession: { min: 2, max: 80 },
  organization: { max: 120 },
  yearsOfExperience: { min: 0, max: 80 },
  languages: { min: 1, max: 10, itemMax: 40 },
  otherInterests: { min: 2, max: 300 },
  workExperience: { maxItems: 10, fieldMax: 100 },
  workedProjects: { maxItems: 10, titleMax: 100, descriptionMax: 300, linkMax: 300 },
  education: { maxItems: 10, fieldMax: 100, yearMax: 20 },
  url: { max: 300 },
} as const;

export const PROFILE_AVATAR_LIMITS = {
  maxBytes: 2 * 1024 * 1024,
  types: ["image/png", "image/jpeg", "image/webp", "image/gif"],
} as const;

export const PROFESSION_SUGGESTIONS = [
  "Student",
  "Software Engineer",
  "Product Designer",
  "Data Scientist / Researcher",
  "Teacher / Educator",
  "Doctor / Healthcare Worker",
  "Civil / Mechanical Engineer",
  "Community Organizer",
  "Founder / Entrepreneur",
  "Freelancer / Consultant",
  "Operations / Logistics",
  "Policy / Civic Worker",
] as const;

export const COMMON_LANGUAGES = [
  "English",
  "Hindi",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Marathi",
  "Gujarati",
  "Spanish",
  "French",
  "German",
  "Arabic",
  "Mandarin",
  "Japanese",
  "Portuguese",
] as const;

export type AvatarPreset = {
  id: string;
  label: string;
  url: string;
};

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "ember", label: "Ember Orbit", url: "/avatars/preset-ember.svg" },
  { id: "cobalt", label: "Cobalt Wave", url: "/avatars/preset-cobalt.svg" },
  { id: "emerald", label: "Mint Leaf", url: "/avatars/preset-emerald.svg" },
  { id: "signal", label: "Solar Gold", url: "/avatars/preset-signal.svg" },
  { id: "violet", label: "Prism Violet", url: "/avatars/preset-violet.svg" },
  { id: "night", label: "Midnight Horizon", url: "/avatars/preset-night.svg" },
];

export const AVATAR_PRESET_URLS = new Set(AVATAR_PRESETS.map((p) => p.url));

/** Lowercase letters, numbers, and underscores, 3-24 chars, starting and ending with letter or digit. */
export const USERNAME_REGEX = /^[a-z0-9][a-z0-9_]{1,22}[a-z0-9]$/;

export function normaliseUsername(raw: string | null | undefined): string {
  return (raw ?? "").trim().replace(/^@+/, "").toLowerCase();
}

export function formatHandle(username: string | null | undefined): string | null {
  const clean = normaliseUsername(username);
  return clean ? `@${clean}` : null;
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_REGEX.test(normaliseUsername(raw));
}
