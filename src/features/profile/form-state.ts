import type { EducationItem, WorkExperienceItem, WorkedProjectItem } from "@/core/profile-rules";
import type { PickOptions, ProfileInput } from "@/core/profiles";
import type { User } from "@/core/users";

export type ProfileFormState = {
  errors: Record<string, string>;
  values?: Partial<ProfileInput>;
  saved?: boolean;
};

export const EMPTY_PROFILE_STATE: ProfileFormState = { errors: {} };

export type ProfileInitialData = {
  userId: string;
  name: string;
  username: string;
  phoneNumber: string;
  phoneNumberAlt: string;
  email: string;
  address: string;
  city: string;
  country: string;
  profession: string;
  skillIds: string[];
  interestIds: string[];
  otherInterests: string;
  languages: string[];
  dateOfBirth: string;
  avatarUrl: string | null;
  organization: string;
  yearsOfExperience: string;
  pastWorkExperience: WorkExperienceItem[];
  workedOnProjects: WorkedProjectItem[];
  education: EducationItem[];
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
};

export function toProfileInitialData(user: User, picks: PickOptions): ProfileInitialData {
  return {
    userId: user.id,
    name: user.name ?? "",
    username: user.username ?? "",
    phoneNumber: user.phoneNumber ?? "",
    phoneNumberAlt: user.phoneNumberAlt ?? "",
    email: user.email ?? "",
    address: user.address ?? "",
    city: user.city ?? "",
    country: user.country ?? "",
    profession: user.profession ?? "",
    skillIds: picks.skills.map((s) => s.id),
    interestIds: picks.interests.map((i) => i.id),
    otherInterests: user.otherInterests ?? "",
    languages: Array.isArray(user.languages) ? user.languages : [],
    dateOfBirth: user.dateOfBirth ?? "",
    avatarUrl: user.avatarUrl ?? null,
    organization: user.organization ?? "",
    yearsOfExperience: user.yearsOfExperience !== null && user.yearsOfExperience !== undefined ? String(user.yearsOfExperience) : "",
    pastWorkExperience: Array.isArray(user.pastWorkExperience) ? user.pastWorkExperience : [],
    workedOnProjects: Array.isArray(user.workedOnProjects) ? user.workedOnProjects : [],
    education: Array.isArray(user.education) ? user.education : [],
    githubUrl: user.githubUrl ?? "",
    linkedinUrl: user.linkedinUrl ?? "",
    portfolioUrl: user.portfolioUrl ?? "",
  };
}

function parseJsonList<T>(raw: FormDataEntryValue | null, fallback: T[] = []): T[] {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function parseProfileFormData(formData: FormData): ProfileInput {
  const str = (key: string) => String(formData.get(key) ?? "");
  return {
    name: str("name"),
    username: str("username"),
    phoneNumber: str("phoneNumber"),
    email: str("email"),
    address: str("address"),
    city: str("city"),
    country: str("country"),
    profession: str("profession"),
    skillIds: formData.getAll("skills").map(String),
    interestIds: formData.getAll("interests").map(String),
    otherInterests: formData.get("otherInterestsEnabled") === "1" ? str("otherInterests") : "",
    languages: parseJsonList<string>(formData.get("languagesJson"), formData.getAll("languages").map(String)),
    phoneNumberAlt: str("phoneNumberAlt"),
    dateOfBirth: str("dateOfBirth"),
    avatarUrl: str("avatarUrl") || null,
    organization: str("organization"),
    yearsOfExperience: str("yearsOfExperience"),
    pastWorkExperience: parseJsonList<WorkExperienceItem>(formData.get("pastWorkExperienceJson")),
    workedOnProjects: parseJsonList<WorkedProjectItem>(formData.get("workedOnProjectsJson")),
    education: parseJsonList<EducationItem>(formData.get("educationJson")),
    githubUrl: str("githubUrl"),
    linkedinUrl: str("linkedinUrl"),
    portfolioUrl: str("portfolioUrl"),
  };
}
