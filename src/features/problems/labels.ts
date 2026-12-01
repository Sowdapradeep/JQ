import type { Frequency, Impact } from "@/core/problem-rules";
import type { ProblemStatus } from "@/core/problems";

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  daily: "Every day",
  weekly: "Every week",
  monthly: "Every month",
  rarely: "Now and then",
};

export const IMPACT_LABELS: Record<Impact, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const STATUS_LABELS: Record<ProblemStatus, string> = {
  open: "Open",
  being_solved: "Being solved",
  solved: "Solved",
};

/** "1 person", "10 people". */
export const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);

/** "1 person faces this", "10 people face this". */
export const facingText = (n: number) => `${people(n)} ${n === 1 ? "faces" : "face"} this`;

// Dates are rendered on the server; show them in India time, where our users are.
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
export const formatDate = (d: Date) => dateFormat.format(d);
const dateTimeFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
/** "29 Nov 2026, 10:12 pm" in India time. */
export const formatDateTime = (d: Date) => dateTimeFormat.format(d);

/** "just now", "5m ago", "3h ago", "2d ago"; older than a week falls back to the date. */
export function formatAgo(d: Date, now: Date = new Date()) {
  const s = Math.max(0, (now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(d);
}
