/**
 * Problem rules shared by the core and the browser form. No database imports here,
 * so client components can use it.
 */

export const FREQUENCIES = ["daily", "weekly", "monthly", "rarely"] as const;
export const IMPACTS = ["low", "medium", "high", "critical"] as const;
export type Frequency = (typeof FREQUENCIES)[number];
export type Impact = (typeof IMPACTS)[number];

export const LIMITS = {
  title: { min: 5, max: 120 },
  description: { min: 20, max: 5000 },
  whoExperiences: { min: 3, max: 300 },
  workaround: { max: 2000 },
  tags: { min: 1, max: 5 },
  tag: { min: 2, max: 30 },
  experience: { max: 2000 },
} as const;

export const COMMENT_LIMITS = { body: { max: 2000 } } as const;

/** Flood protection: at most this many new Problems per person in the last hour. */
export const POSTING_LIMIT = { perHour: 10 } as const;
