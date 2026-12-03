import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid, vector } from "drizzle-orm/pg-core";
import { FREQUENCIES, IMPACTS } from "../problem-rules";
import { REACHES } from "../places";
import type { EducationItem, WorkExperienceItem, WorkedProjectItem } from "../profile-rules";

/**
 * A person using Connectify. Created on first sign-in.
 * `authId` is the id given by the auth provider (Supabase Auth, or the test sign-in).
 */
export const userRole = pgEnum("user_role", ["user", "admin"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  authId: text("auth_id").notNull().unique(),
  name: text("name").notNull(),
  username: text("username").unique(),
  email: text("email"),
  phoneNumber: text("phone_number"),
  phoneNumberAlt: text("phone_number_alt"),
  address: text("address"),
  city: text("city"),
  country: text("country"),
  profession: text("profession"),
  languages: jsonb("languages").$type<string[]>().notNull().default([]),
  dateOfBirth: text("date_of_birth"),
  avatarUrl: text("avatar_url"),
  avatarFileKey: text("avatar_file_key"),
  organization: text("organization"),
  yearsOfExperience: integer("years_of_experience"),
  pastWorkExperience: jsonb("past_work_experience").$type<WorkExperienceItem[]>().notNull().default([]),
  workedOnProjects: jsonb("worked_on_projects").$type<WorkedProjectItem[]>().notNull().default([]),
  education: jsonb("education").$type<EducationItem[]>().notNull().default([]),
  otherInterests: text("other_interests"),
  githubUrl: text("github_url"),
  linkedinUrl: text("linkedin_url"),
  portfolioUrl: text("portfolio_url"),
  /** Explicit completion flag checked on sign-in and workspace entry. */
  onboardingComplete: boolean("onboarding_complete").notNull().default(false),
  /** Set when onboarding completes; null means onboarding is still due. */
  onboardedAt: timestamp("onboarded_at", { withTimezone: true, precision: 3 }),
  /** "admin" for the startup team (moderation, verification, settings); everyone else is "user". */
  role: userRole("role").notNull().default("user"),
  /** Set by an admin for companies, NGOs and known people; only they can post Precious Problems. */
  verifiedAt: timestamp("verified_at", { withTimezone: true, precision: 3 }),
  /** Suspended people can read but not post anything. */
  suspendedAt: timestamp("suspended_at", { withTimezone: true, precision: 3 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS(); // server code uses the owner role; browsers get no direct access

export const problemFrequency = pgEnum("problem_frequency", FREQUENCIES);
export const problemImpact = pgEnum("problem_impact", IMPACTS);
export const problemReach = pgEnum("problem_reach", REACHES);

/** A real-world problem someone experiences. Always public. */
export const problems = pgTable(
  "problems",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    whoExperiences: text("who_experiences").notNull(),
    workaround: text("workaround"),
    /** Set when an admin hides it after a report: it disappears from every list and page. */
    hiddenAt: timestamp("hidden_at", { withTimezone: true, precision: 3 }),
    frequency: problemFrequency("frequency").notNull(),
    impact: problemImpact("impact").notNull(),
    /** Where it happens: everywhere, one country, or one city (see src/core/places.ts). */
    reach: problemReach("reach").notNull().default("everywhere"),
    /** ISO country code: the country itself (reach "country") or the place's country (reach "place"). */
    country: text("country"),
    /** A place id from src/core/places.ts (reach "place" only). Cities, never exact addresses. */
    place: text("place"),
    // Millisecond precision so feed cursors (JS Dates) match rows exactly.
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    index("problems_latest_idx").on(t.createdAt.desc(), t.id.desc()),
    index("problems_visible_latest_idx").on(t.createdAt.desc(), t.id.desc()).where(sql`${t.hiddenAt} is null`),
    index("problems_visible_country_idx").on(t.country, t.createdAt.desc(), t.id.desc()).where(sql`${t.hiddenAt} is null`),
    index("problems_visible_place_idx").on(t.place, t.createdAt.desc(), t.id.desc()).where(sql`${t.hiddenAt} is null`),
  ],
).enableRLS();

/** A topic label, stored normalised (lowercase, hyphenated). */
export const tags = pgTable("tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
}).enableRLS();

export const problemTags = pgTable(
  "problem_tags",
  {
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.problemId, t.tagId] }), index("problem_tags_tag_idx").on(t.tagId)],
).enableRLS();

/**
 * "I face this too": one per (user, Problem), with an optional written experience.
 * The unique index makes "one per user" hold even when two clicks race.
 */
export const contributions = pgTable(
  "contributions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    experience: text("experience"),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("contributions_problem_user_idx").on(t.problemId, t.userId),
    index("contributions_problem_recent_idx").on(t.problemId, t.updatedAt.desc()),
    index("contributions_user_idx").on(t.userId),
  ],
).enableRLS();

/**
 * Admin-tunable values (Validated thresholds, later Trending weights, …), one row per key.
 * Code defaults in core/settings.ts apply when a row is missing.
 */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
}).enableRLS();

/**
 * Activity log that feeds Trending. Any feature adds rows with its own `kind`
 * ("contribution", later "solution", "room_opened", …); the ranking never lists kinds.
 */
export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    index("activities_recent_idx").on(t.createdAt.desc()),
    index("activities_problem_kind_actor_idx").on(t.problemId, t.kind, t.actorId),
  ],
).enableRLS();

export const clanMemberStatus = pgEnum("clan_member_status", ["pending", "active"]);

/** A group of people who solve Problems together. One Owner, many Members. */
export const clans = pgTable("clans", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** URL name, derived from `name`; unique ignoring case, spacing and punctuation. */
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  domain: text("domain"),
  description: text("description").notNull().default(""),
  avatarUrl: text("avatar_url"),
  /** Set when the Owner uploaded the avatar (bytes in storage); avatar_url then points at our route. */
  avatarStorageKey: text("avatar_storage_key"),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
}).enableRLS();

/**
 * Who is in a Clan. The Owner has an active row too, so "members of" and "Clans of" are one query
 * each; who the Owner is comes only from clans.owner_id. A join request is a `pending` row;
 * approving makes it `active`; rejecting, removing and leaving delete it.
 */
export const clanMembers = pgTable(
  "clan_members",
  {
    clanId: uuid("clan_id")
      .notNull()
      .references(() => clans.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: clanMemberStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.clanId, t.userId] }),
    index("clan_members_user_idx").on(t.userId),
    index("clan_members_clan_status_idx").on(t.clanId, t.status),
  ],
).enableRLS();

export const roomKind = pgEnum("room_kind", ["general", "problem"]);

/**
 * A Clan's working space: one General room per Clan, plus at most one Room per Problem the Clan
 * works on. Rooms and everything in them are visible to the Clan's members only.
 */
export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clanId: uuid("clan_id")
      .notNull()
      .references(() => clans.id, { onDelete: "cascade" }),
    kind: roomKind("kind").notNull(),
    /** Set for Problem Rooms, null for the General room. */
    problemId: uuid("problem_id").references(() => problems.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("rooms_clan_problem_idx").on(t.clanId, t.problemId),
    uniqueIndex("rooms_one_general_idx").on(t.clanId).where(sql`${t.kind} = 'general'`),
    index("rooms_problem_idx").on(t.problemId),
  ],
).enableRLS();

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Set when an admin hides it after a report: it disappears from every list and page. */
    hiddenAt: timestamp("hidden_at", { withTimezone: true, precision: 3 }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  // "Messages after (time, id)" for live updates is a range read on this index.
  (t) => [index("messages_room_time_idx").on(t.roomId, t.createdAt, t.id)],
).enableRLS();

export const taskStatus = pgEnum("task_status", ["todo", "doing", "done"]);

/** A Room's task board. Status moves freely between the three columns. */
export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: taskStatus("status").notNull().default("todo"),
    /** Must be an active member of the Room's Clan (checked in core/tasks.ts). */
    assigneeId: uuid("assignee_id").references(() => users.id, { onDelete: "set null" }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("tasks_room_idx").on(t.roomId, t.createdAt)],
).enableRLS();

/** Files shared in a Room. The bytes live in storage under `storage_key`; this is the record members see. */
export const roomFiles = pgTable(
  "room_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    uploaderId: uuid("uploader_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("room_files_room_idx").on(t.roomId, t.createdAt)],
).enableRLS();

/** Discussion on a Problem, separate from Contributions ("I face this too") and Solutions. */
export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Set when an admin hides it after a report: it disappears from every list and page. */
    hiddenAt: timestamp("hidden_at", { withTimezone: true, precision: 3 }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
    editedAt: timestamp("edited_at", { withTimezone: true, precision: 3 }),
  },
  (t) => [
    index("comments_problem_idx").on(t.problemId, t.createdAt),
    index("comments_visible_problem_recent_idx").on(t.problemId, t.createdAt.desc(), t.id.desc()).where(sql`${t.hiddenAt} is null`),
  ],
).enableRLS();

/** Fixed, admin-editable lists people pick from during onboarding. */
export const skills = pgTable("skills", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
}).enableRLS();

export const interests = pgTable("interests", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
}).enableRLS();

export const userSkills = pgTable(
  "user_skills",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.skillId] }), index("user_skills_skill_idx").on(t.skillId)],
).enableRLS();

export const userInterests = pgTable(
  "user_interests",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    interestId: uuid("interest_id")
      .notNull()
      .references(() => interests.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.interestId] }), index("user_interests_interest_idx").on(t.interestId)],
).enableRLS();

export const attachmentKind = pgEnum("attachment_kind", ["file", "link"]);

/** Evidence attached to a Problem: uploaded files (bytes in storage under `storage_key`) or links. */
export const problemAttachments = pgTable(
  "problem_attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    kind: attachmentKind("kind").notNull(),
    /** File name, or the link's label. */
    name: text("name").notNull(),
    url: text("url"),
    contentType: text("content_type"),
    size: integer("size"),
    storageKey: text("storage_key").unique(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("problem_attachments_problem_idx").on(t.problemId, t.createdAt)],
).enableRLS();

/** Length of every stored embedding. Providers must return vectors of exactly this size. */
export const EMBEDDING_DIMENSIONS = 1024;

/**
 * One meaning-vector per Problem (pgvector), for related Problems, duplicate warnings and search.
 * `model` names the provider that made it: vectors from different models are never compared.
 */
export const problemEmbeddings = pgTable(
  "problem_embeddings",
  {
    problemId: uuid("problem_id")
      .primaryKey()
      .references(() => problems.id, { onDelete: "cascade" }),
    model: text("model").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("problem_embeddings_hnsw_idx").using("hnsw", t.embedding.op("vector_cosine_ops"))],
).enableRLS();

/** Who follows whom. Following someone brings their Problems into your For-you feed. */
export const userFollows = pgTable(
  "user_follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followeeId: uuid("followee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followeeId] }),
    index("user_follows_followee_idx").on(t.followeeId),
    check("user_follows_not_self", sql`${t.followerId} <> ${t.followeeId}`),
  ],
).enableRLS();

/** Tags a person follows. Problems with these tags rank higher in their For-you feed. */
export const tagFollows = pgTable(
  "tag_follows",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tagId] }), index("tag_follows_tag_idx").on(t.tagId)],
).enableRLS();

/**
 * A finished fix someone proposes for a Problem. Proposing makes the author (or the Clan, when
 * proposed on its behalf) a Survivor of that Problem. A Solved Problem still takes new Solutions.
 */
export const solutions = pgTable(
  "solutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problems.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Proposed on behalf of this Clan (the author was a member then). */
    clanId: uuid("clan_id").references(() => clans.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    /** Set when an admin hides it after a report: it disappears from every list and page. */
    hiddenAt: timestamp("hidden_at", { withTimezone: true, precision: 3 }),
    /** https links, at most a few. */
    links: jsonb("links").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    index("solutions_problem_idx").on(t.problemId, t.createdAt),
    index("solutions_visible_problem_idx").on(t.problemId).where(sql`${t.hiddenAt} is null`),
    index("solutions_author_idx").on(t.authorId),
    index("solutions_clan_idx").on(t.clanId),
  ],
).enableRLS();

/** "faced": the starrer faces the Problem (had a Contribution when starring); "normal": everyone else. */
export const starKind = pgEnum("star_kind", ["faced", "normal"]);

/** One star per person per Solution. Its kind is fixed when given. */
export const solutionStars = pgTable(
  "solution_stars",
  {
    solutionId: uuid("solution_id")
      .notNull()
      .references(() => solutions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: starKind("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.solutionId, t.userId] }), index("solution_stars_user_idx").on(t.userId)],
).enableRLS();

/** Files attached to a Solution by its author. Bytes in storage under `storage_key`. */
export const solutionFiles = pgTable(
  "solution_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    solutionId: uuid("solution_id")
      .notNull()
      .references(() => solutions.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("solution_files_solution_idx").on(t.solutionId, t.createdAt)],
).enableRLS();

/**
 * In-app notifications, one row per recipient. `type` is a key from core/notifications.ts, so new
 * features add types without changing this table, the bell or the list.
 */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    /** One line saying what happened, written when it happened. */
    text: text("text").notNull(),
    /** Where clicking it goes. */
    href: text("href").notNull(),
    readAt: timestamp("read_at", { withTimezone: true, precision: 3 }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    index("notifications_user_recent_idx").on(t.userId, t.createdAt.desc()),
    index("notifications_user_unread_idx").on(t.userId).where(sql`${t.readAt} is null`),
  ],
).enableRLS();

/** Types a person switched off. A missing row means on. */
export const notificationMutes = pgTable(
  "notification_mutes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.type] })],
).enableRLS();

export const huntStatus = pgEnum("hunt_status", ["open", "assigned", "submitted", "completed"]);

/**
 * Treasure Hunt: paid work posted by a verified account, like a freelance job. Separate from
 * Problems: no "I face this too", never in the normal feeds, not counted for validation. The
 * reward is shown only; payment happens outside the platform and no payment data is stored.
 */
export const preciousProblems = pgTable(
  "precious_problems",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    posterId: uuid("poster_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    rewardAmount: integer("reward_amount").notNull(),
    rewardCurrency: text("reward_currency").notNull(),
    links: jsonb("links").$type<string[]>().notNull().default([]),
    /** Set when an admin hides it after a report: it disappears from every list and page. */
    hiddenAt: timestamp("hidden_at", { withTimezone: true, precision: 3 }),
    status: huntStatus("status").notNull().default("open"),
    /** The one application the work is assigned to (status assigned, submitted or completed). */
    assignedApplicationId: uuid("assigned_application_id"),
    deadline: timestamp("deadline", { withTimezone: true, precision: 3 }),
    completedAt: timestamp("completed_at", { withTimezone: true, precision: 3 }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("precious_problems_status_idx").on(t.status, t.createdAt.desc())],
).enableRLS();

/** One application per person per Precious Problem, for themselves or for a Clan they are in. */
export const huntApplications = pgTable(
  "hunt_applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    preciousId: uuid("precious_id")
      .notNull()
      .references(() => preciousProblems.id, { onDelete: "cascade" }),
    applicantId: uuid("applicant_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clanId: uuid("clan_id").references(() => clans.id, { onDelete: "set null" }),
    pitch: text("pitch").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("hunt_applications_one_each_idx").on(t.preciousId, t.applicantId)],
).enableRLS();

export const huntDecision = pgEnum("hunt_decision", ["pending", "accepted", "sent_back"]);

/** Work handed in by the assignee. The poster alone accepts it or sends it back. */
export const huntSubmissions = pgTable(
  "hunt_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    preciousId: uuid("precious_id")
      .notNull()
      .references(() => preciousProblems.id, { onDelete: "cascade" }),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => huntApplications.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    links: jsonb("links").$type<string[]>().notNull().default([]),
    decision: huntDecision("decision").notNull().default("pending"),
    /** The poster's note when sending work back. */
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("hunt_submissions_precious_idx").on(t.preciousId, t.createdAt)],
).enableRLS();

/** Community stars on submitted work: a public quality signal that decides nothing. */
export const huntSubmissionStars = pgTable(
  "hunt_submission_stars",
  {
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => huntSubmissions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.submissionId, t.userId] })],
).enableRLS();

export const reportTarget = pgEnum("report_target", ["problem", "solution", "comment", "message", "precious", "user"]);
export const reportSource = pgEnum("report_source", ["user", "ai"]);
export const reportStatus = pgEnum("report_status", ["open", "resolved"]);

/**
 * The moderation queue: reports from people and flags from the AI check. Nothing is removed
 * automatically; an admin resolves each one (hide, warn, suspend, remove verification, or dismiss).
 */
export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    targetType: reportTarget("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
    /** Who reported it; null for AI flags. */
    reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
    source: reportSource("source").notNull().default("user"),
    reason: text("reason").notNull(),
    status: reportStatus("status").notNull().default("open"),
    /** What the admin did, in words ("Hidden", "Warned the author", "Dismissed"…). */
    resolution: text("resolution"),
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true, precision: 3 }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("reports_open_idx").on(t.status, t.createdAt), index("reports_target_idx").on(t.targetType, t.targetId)],
).enableRLS();

/** Warnings an admin gave a person. */
export const userWarnings = pgTable(
  "user_warnings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    adminId: uuid("admin_id").references(() => users.id, { onDelete: "set null" }),
    message: text("message").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("user_warnings_user_idx").on(t.userId)],
).enableRLS();

/** Files a poster attaches to a Precious Problem. Bytes in storage under `storage_key`. */
export const huntFiles = pgTable(
  "hunt_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    preciousId: uuid("precious_id")
      .notNull()
      .references(() => preciousProblems.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [index("hunt_files_precious_idx").on(t.preciousId, t.createdAt)],
).enableRLS();

/**
 * Private testing: when the app runs invite-only (PRIVATE_BETA=1), only these emails (and
 * admins) can sign in. Admins manage the list in /admin.
 */
export const invites = pgTable("invites", {
  email: text("email").primaryKey(),
  invitedBy: uuid("invited_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
}).enableRLS();

/** Direct 1-on-1 chat messages between Connectify members (friends, colleagues, peers). */
export const directMessages = pgTable(
  "direct_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    recipientId: uuid("recipient_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true, precision: 3 }),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (t) => [
    index("direct_messages_pair_time_idx").on(t.senderId, t.recipientId, t.createdAt, t.id),
    index("direct_messages_inbox_idx").on(t.recipientId, t.readAt, t.createdAt),
    index("direct_messages_sender_recent_idx").on(t.senderId, t.createdAt.desc(), t.id.desc()),
    index("direct_messages_recipient_recent_idx").on(t.recipientId, t.createdAt.desc(), t.id.desc()),
    check("direct_messages_not_self", sql`${t.senderId} <> ${t.recipientId}`),
  ],
).enableRLS();
