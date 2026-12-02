/** Clan rules shared by the core and the browser form. No database imports here. */
export const CLAN_LIMITS = {
  name: { min: 3, max: 40 },
  domain: { max: 60 },
  description: { max: 1000 },
  message: { max: 2000 },
} as const;

export const TASK_LIMITS = { title: { max: 200 } } as const;

/** Uploaded Clan pictures: images only, up to 2 MB. */
export const AVATAR_LIMITS = { maxBytes: 2 * 1024 * 1024, types: ["image/png", "image/jpeg", "image/webp", "image/gif"] } as const;
