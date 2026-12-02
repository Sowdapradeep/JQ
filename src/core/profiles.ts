import { and, asc, eq, ne, sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import { pgCode } from "./pg-errors";
import {
  AVATAR_PRESET_URLS,
  PROFILE_AVATAR_LIMITS,
  PROFILE_LIMITS,
  USERNAME_REGEX,
  normaliseUsername,
  type EducationItem,
  type WorkExperienceItem,
  type WorkedProjectItem,
} from "./profile-rules";

/**
 * Onboarding & Profile management: required identity, location, profession, skills, interests and
 * languages at onboarding, plus optional career/education/project/link details editable anytime on
 * /profile/edit.
 */

const { users, skills, interests, userSkills, userInterests } = schema;

export type PickOption = { id: string; name: string };
export type PickOptions = { skills: PickOption[]; interests: PickOption[] };
export type PicksInput = { skillIds: string[]; interestIds: string[] };
export type SavePicksResult = { ok: true } | { ok: false; errors: Record<string, string> };

export type ProfileInput = {
  name: string;
  username: string;
  phoneNumber: string;
  email: string;
  address: string;
  city: string;
  country: string;
  profession: string;
  skillIds: string[];
  interestIds: string[];
  otherInterests?: string | null;
  languages: string[];
  // Optional fields
  phoneNumberAlt?: string | null;
  dateOfBirth?: string | null;
  avatarUrl?: string | null;
  organization?: string | null;
  yearsOfExperience?: string | number | null;
  pastWorkExperience?: WorkExperienceItem[];
  workedOnProjects?: WorkedProjectItem[];
  education?: EducationItem[];
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
};

export type SaveProfileResult = { ok: true } | { ok: false; errors: Record<string, string> };
export type SetUserAvatarResult =
  | { ok: true; avatarUrl: string; previousKey: string | null }
  | { ok: false; reason: "type" | "size" | "not_found" };

export const PICK_LIMITS = { min: 1, max: 10 } as const;

export async function listPickOptions(db: Db): Promise<PickOptions> {
  const [s, i] = await Promise.all([
    db.select({ id: skills.id, name: skills.name }).from(skills).orderBy(asc(skills.sortOrder), asc(skills.name)),
    db.select({ id: interests.id, name: interests.name }).from(interests).orderBy(asc(interests.sortOrder), asc(interests.name)),
  ]);
  return { skills: s, interests: i };
}

export async function getProfilePicks(db: Db, userId: string): Promise<PickOptions> {
  const [s, i] = await Promise.all([
    db
      .select({ id: skills.id, name: skills.name })
      .from(userSkills)
      .innerJoin(skills, eq(skills.id, userSkills.skillId))
      .where(eq(userSkills.userId, userId))
      .orderBy(asc(skills.sortOrder), asc(skills.name)),
    db
      .select({ id: interests.id, name: interests.name })
      .from(userInterests)
      .innerJoin(interests, eq(interests.id, userInterests.interestId))
      .where(eq(userInterests.userId, userId))
      .orderBy(asc(interests.sortOrder), asc(interests.name)),
  ]);
  return { skills: s, interests: i };
}

/** Checks one list of picks against its options; returns the error message, if any. */
function checkPicks(one: string, many: string, picked: string[], valid: Set<string>): string | null {
  if (picked.length < PICK_LIMITS.min) return `Pick at least one ${one}.`;
  if (picked.length > PICK_LIMITS.max) return `Pick at most ${PICK_LIMITS.max} ${many}.`;
  if (picked.some((id) => !valid.has(id))) return `Choose ${many} from the list.`;
  return null;
}

/** Replaces the person's skills and interests, all or nothing, and marks onboarding done. */
export async function savePicks(db: Db, userId: string, input: PicksInput): Promise<SavePicksResult> {
  const skillIds = [...new Set(input.skillIds)];
  const interestIds = [...new Set(input.interestIds)];
  const options = await listPickOptions(db);

  const errors: Record<string, string> = {};
  const skillErr = checkPicks("skill", "skills", skillIds, new Set(options.skills.map((s) => s.id)));
  if (skillErr) errors.skills = skillErr;
  const interestErr = checkPicks("interest", "interests", interestIds, new Set(options.interests.map((i) => i.id)));
  if (interestErr) errors.interests = interestErr;
  if (Object.keys(errors).length) return { ok: false, errors };

  await db.transaction(async (tx) => {
    await tx.delete(userSkills).where(eq(userSkills.userId, userId));
    await tx.insert(userSkills).values(skillIds.map((skillId) => ({ userId, skillId })));
    await tx.delete(userInterests).where(eq(userInterests.userId, userId));
    await tx.insert(userInterests).values(interestIds.map((interestId) => ({ userId, interestId })));
    await tx
      .update(users)
      .set({ onboardingComplete: true, onboardedAt: sql`coalesce(${users.onboardedAt}, now())`, updatedAt: sql`now()` })
      .where(eq(users.id, userId));
  });
  return { ok: true };
}

// ---- Full profile validation & persistence ------------------------------------------------

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const PHONE_RE = /^[+\d][\d\s()-]{5,22}\d$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function validAvatarUrl(raw: string, userId: string): boolean {
  if (AVATAR_PRESET_URLS.has(raw)) return true;
  if (raw.startsWith(`/people/${userId}/avatar`)) return true;
  try {
    return new URL(raw).protocol === "https:";
  } catch {
    return false;
  }
}

function checkText(value: string, label: string, { min, max }: { min: number; max: number }): string | null {
  if (!value) return `${label} is required.`;
  if (value.length < min) return `${label} needs at least ${min} characters.`;
  if (value.length > max) return `${label} can be at most ${max} characters.`;
  return null;
}

function cleanLanguages(raw: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const clean = text(item).replace(/\s+/g, " ");
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function validateExperience(items: WorkExperienceItem[] | undefined): { value: WorkExperienceItem[]; error: string | null } {
  const cleaned: WorkExperienceItem[] = [];
  for (const item of items ?? []) {
    const role = text(item.role);
    const company = text(item.company);
    const duration = text(item.duration);
    if (!role && !company && !duration) continue;
    if (!role || !company) return { value: [], error: "Each work experience needs a role and company." };
    if (Math.max(role.length, company.length, duration.length) > PROFILE_LIMITS.workExperience.fieldMax) {
      return { value: [], error: `Work experience fields can be at most ${PROFILE_LIMITS.workExperience.fieldMax} characters.` };
    }
    cleaned.push({ role, company, duration });
  }
  if (cleaned.length > PROFILE_LIMITS.workExperience.maxItems) {
    return { value: [], error: `Add at most ${PROFILE_LIMITS.workExperience.maxItems} work experiences.` };
  }
  return { value: cleaned, error: null };
}

function validateProjects(items: WorkedProjectItem[] | undefined): { value: WorkedProjectItem[]; error: string | null } {
  const cleaned: WorkedProjectItem[] = [];
  for (const item of items ?? []) {
    const title = text(item.title);
    const description = text(item.description);
    const link = text(item.link);
    if (!title && !description && !link) continue;
    if (!title) return { value: [], error: "Each project needs a title." };
    if (title.length > PROFILE_LIMITS.workedProjects.titleMax) {
      return { value: [], error: `Project titles can be at most ${PROFILE_LIMITS.workedProjects.titleMax} characters.` };
    }
    if (description.length > PROFILE_LIMITS.workedProjects.descriptionMax) {
      return { value: [], error: `Project descriptions can be at most ${PROFILE_LIMITS.workedProjects.descriptionMax} characters.` };
    }
    if (link && (link.length > PROFILE_LIMITS.workedProjects.linkMax || !validHttpUrl(link))) {
      return { value: [], error: "Project links must start with https:// or http://." };
    }
    cleaned.push({ title, description, link });
  }
  if (cleaned.length > PROFILE_LIMITS.workedProjects.maxItems) {
    return { value: [], error: `Add at most ${PROFILE_LIMITS.workedProjects.maxItems} projects.` };
  }
  return { value: cleaned, error: null };
}

function validateEducation(items: EducationItem[] | undefined): { value: EducationItem[]; error: string | null } {
  const cleaned: EducationItem[] = [];
  for (const item of items ?? []) {
    const degree = text(item.degree);
    const institution = text(item.institution);
    const year = text(item.year);
    if (!degree && !institution && !year) continue;
    if (!degree || !institution) return { value: [], error: "Each education entry needs a degree and institution." };
    if (Math.max(degree.length, institution.length) > PROFILE_LIMITS.education.fieldMax || year.length > PROFILE_LIMITS.education.yearMax) {
      return { value: [], error: "Education fields are too long." };
    }
    cleaned.push({ degree, institution, year });
  }
  if (cleaned.length > PROFILE_LIMITS.education.maxItems) {
    return { value: [], error: `Add at most ${PROFILE_LIMITS.education.maxItems} education entries.` };
  }
  return { value: cleaned, error: null };
}

export async function isUsernameAvailable(db: Db, rawUsername: string, excludeUserId?: string): Promise<boolean> {
  const clean = normaliseUsername(rawUsername);
  if (!USERNAME_REGEX.test(clean)) return false;
  const where = excludeUserId ? and(eq(users.username, clean), ne(users.id, excludeUserId)) : eq(users.username, clean);
  const [existing] = await db.select({ id: users.id }).from(users).where(where);
  return !existing;
}

/** Validates and saves a member's full onboarding/profile details, marking onboarding complete. */
export async function saveProfile(db: Db, userId: string, raw: ProfileInput): Promise<SaveProfileResult> {
  const options = await listPickOptions(db);
  const errors: Record<string, string> = {};

  const name = text(raw.name).replace(/\s+/g, " ");
  const username = normaliseUsername(raw.username);
  const phoneNumber = text(raw.phoneNumber);
  const email = text(raw.email).toLowerCase();
  const address = text(raw.address);
  const city = text(raw.city);
  const country = text(raw.country);
  const profession = text(raw.profession);
  const skillIds = [...new Set(raw.skillIds)];
  const interestIds = [...new Set(raw.interestIds)];
  const otherInterests = text(raw.otherInterests) || null;
  const languages = cleanLanguages(raw.languages);

  const nameErr = checkText(name, "Full name", PROFILE_LIMITS.name);
  if (nameErr) errors.name = nameErr;

  if (!username) errors.username = "Username is required.";
  else if (!USERNAME_REGEX.test(username)) {
    errors.username = "Username must be 3–24 characters using lowercase letters, numbers, or underscores.";
  }

  if (!phoneNumber) errors.phoneNumber = "Phone number is required.";
  else if (!PHONE_RE.test(phoneNumber)) errors.phoneNumber = "Enter a valid phone number.";

  if (!email) errors.email = "Email is required.";
  else if (email.length > PROFILE_LIMITS.email.max || !EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";

  const addressErr = checkText(address, "Address", PROFILE_LIMITS.address);
  if (addressErr) errors.address = addressErr;

  const cityErr = checkText(city, "City", PROFILE_LIMITS.city);
  if (cityErr) errors.city = cityErr;

  const countryErr = checkText(country, "Country", PROFILE_LIMITS.country);
  if (countryErr) errors.country = countryErr;

  const profErr = checkText(profession, "Current profession / status", PROFILE_LIMITS.profession);
  if (profErr) errors.profession = profErr;

  const skillErr = checkPicks("skill", "skills", skillIds, new Set(options.skills.map((s) => s.id)));
  if (skillErr) errors.skills = skillErr;

  const validInterests = new Set(options.interests.map((i) => i.id));
  if (interestIds.length > PICK_LIMITS.max) {
    errors.interests = `Pick at most ${PICK_LIMITS.max} interests.`;
  } else if (interestIds.some((id) => !validInterests.has(id))) {
    errors.interests = "Choose interests from the list.";
  } else if (interestIds.length < PICK_LIMITS.min && !otherInterests) {
    errors.interests = "Pick at least one interest.";
  }

  if (otherInterests) {
    if (otherInterests.length < PROFILE_LIMITS.otherInterests.min) {
      errors.otherInterests = `Please write at least ${PROFILE_LIMITS.otherInterests.min} characters for your domain details.`;
    } else if (otherInterests.length > PROFILE_LIMITS.otherInterests.max) {
      errors.otherInterests = `Other problem domain details can be at most ${PROFILE_LIMITS.otherInterests.max} characters.`;
    }
  }

  if (languages.length < PROFILE_LIMITS.languages.min) errors.languages = "Pick at least one language.";
  else if (languages.length > PROFILE_LIMITS.languages.max) errors.languages = `Pick at most ${PROFILE_LIMITS.languages.max} languages.`;
  else if (languages.some((l) => l.length > PROFILE_LIMITS.languages.itemMax)) {
    errors.languages = `Language names can be at most ${PROFILE_LIMITS.languages.itemMax} characters.`;
  }

  // Optional fields
  const phoneNumberAlt = text(raw.phoneNumberAlt) || null;
  if (phoneNumberAlt && !PHONE_RE.test(phoneNumberAlt)) errors.phoneNumberAlt = "Enter a valid secondary phone number.";

  const dateOfBirth = text(raw.dateOfBirth) || null;
  if (dateOfBirth) {
    const parsed = new Date(`${dateOfBirth}T00:00:00Z`);
    if (!DATE_RE.test(dateOfBirth) || Number.isNaN(parsed.getTime()) || parsed > new Date()) {
      errors.dateOfBirth = "Enter a valid date of birth in the past.";
    }
  }

  const rawAvatar = text(raw.avatarUrl) || null;
  if (rawAvatar && !validAvatarUrl(rawAvatar, userId)) {
    errors.avatarUrl = "Choose a valid avatar preset, upload an image, or use an https:// URL.";
  }

  const organization = text(raw.organization) || null;
  if (organization && organization.length > PROFILE_LIMITS.organization.max) {
    errors.organization = `Organization can be at most ${PROFILE_LIMITS.organization.max} characters.`;
  }

  let yearsOfExperience: number | null = null;
  const rawYears = typeof raw.yearsOfExperience === "number" ? String(raw.yearsOfExperience) : text(raw.yearsOfExperience);
  if (rawYears !== "") {
    const n = Number(rawYears);
    if (!Number.isInteger(n) || n < PROFILE_LIMITS.yearsOfExperience.min || n > PROFILE_LIMITS.yearsOfExperience.max) {
      errors.yearsOfExperience = `Years of work experience must be a whole number between 0 and ${PROFILE_LIMITS.yearsOfExperience.max}.`;
    } else {
      yearsOfExperience = n;
    }
  }

  const exp = validateExperience(raw.pastWorkExperience);
  if (exp.error) errors.pastWorkExperience = exp.error;

  const proj = validateProjects(raw.workedOnProjects);
  if (proj.error) errors.workedOnProjects = proj.error;

  const edu = validateEducation(raw.education);
  if (edu.error) errors.education = edu.error;

  const checkLink = (val: unknown, field: "githubUrl" | "linkedinUrl" | "portfolioUrl", label: string) => {
    const v = text(val) || null;
    if (v && (v.length > PROFILE_LIMITS.url.max || !validHttpUrl(v))) {
      errors[field] = `${label} link must start with https:// or http://.`;
    }
    return v;
  };

  const githubUrl = checkLink(raw.githubUrl, "githubUrl", "GitHub");
  const linkedinUrl = checkLink(raw.linkedinUrl, "linkedinUrl", "LinkedIn");
  const portfolioUrl = checkLink(raw.portfolioUrl, "portfolioUrl", "Portfolio");

  if (!errors.username && !(await isUsernameAvailable(db, username, userId))) {
    errors.username = `Username @${username} is already taken. Try another.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  try {
    await db.transaction(async (tx) => {
      await tx.delete(userSkills).where(eq(userSkills.userId, userId));
      await tx.insert(userSkills).values(skillIds.map((skillId) => ({ userId, skillId })));
      await tx.delete(userInterests).where(eq(userInterests.userId, userId));
      if (interestIds.length > 0) {
        await tx.insert(userInterests).values(interestIds.map((interestId) => ({ userId, interestId })));
      }
      await tx
        .update(users)
        .set({
          name,
          username,
          phoneNumber,
          phoneNumberAlt,
          email,
          address,
          city,
          country,
          profession,
          languages,
          otherInterests,
          dateOfBirth,
          ...(rawAvatar !== null ? { avatarUrl: rawAvatar } : {}),
          ...(rawAvatar && !rawAvatar.startsWith(`/people/${userId}/avatar`) ? { avatarFileKey: null } : {}),
          organization,
          yearsOfExperience,
          pastWorkExperience: exp.value,
          workedOnProjects: proj.value,
          education: edu.value,
          githubUrl,
          linkedinUrl,
          portfolioUrl,
          onboardingComplete: true,
          onboardedAt: sql`coalesce(${users.onboardedAt}, now())`,
          updatedAt: sql`now()`,
        })
        .where(eq(users.id, userId));
    });
    return { ok: true };
  } catch (error) {
    if (pgCode(error) === "23505") {
      return { ok: false, errors: { username: `Username @${username} is already taken. Try another.` } };
    }
    throw error;
  }
}

/** Stores a member's uploaded profile photo and returns the previous storage key for cleanup. */
export async function setUserAvatar(
  db: Db,
  userId: string,
  file: { contentType: string; size: number; storageKey: string },
): Promise<SetUserAvatarResult> {
  if (!PROFILE_AVATAR_LIMITS.types.includes(file.contentType as (typeof PROFILE_AVATAR_LIMITS.types)[number])) {
    return { ok: false, reason: "type" };
  }
  if (file.size === 0 || file.size > PROFILE_AVATAR_LIMITS.maxBytes) return { ok: false, reason: "size" };
  const [current] = await db.select({ avatarFileKey: users.avatarFileKey }).from(users).where(eq(users.id, userId));
  if (!current) return { ok: false, reason: "not_found" };
  const version = file.storageKey.split("-").pop()?.split(".")[0] ?? Date.now().toString(36);
  const avatarUrl = `/people/${userId}/avatar?v=${encodeURIComponent(version)}`;
  await db.update(users).set({ avatarUrl, avatarFileKey: file.storageKey, updatedAt: new Date() }).where(eq(users.id, userId));
  return { ok: true, avatarUrl, previousKey: current.avatarFileKey };
}

export async function userAvatarFile(db: Db, userId: string): Promise<string | null> {
  const [row] = await db.select({ key: users.avatarFileKey }).from(users).where(eq(users.id, userId));
  return row?.key ?? null;
}
