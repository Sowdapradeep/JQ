import {
  CompassIcon,
  LayersIcon,
  type LucideIcon,
  NewspaperIcon,
  OrbitIcon,
  SlidersHorizontalIcon,
  UsersIcon,
  GemIcon,
} from "lucide-react";

/** The product's name lives here only ("Connectify" is a working name). */
export const SITE = {
  name: "Connectify",
  tagline: "Real problems. Solved together.",
  description: "Discover, validate and solve real-world problems together.",
} as const;

/** The public address of the site (NEXT_PUBLIC_SITE_URL), for canonical links, sitemap and Open Graph. */
export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shorter label for the floating nav pill. */
  short?: string;
  /** Extra path prefixes that should also mark this item active. */
  matches?: string[];
  exact?: boolean;
};

export const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "Discover", icon: CompassIcon, exact: true },
  { href: "/feed", label: "Feed", icon: NewspaperIcon },
  { href: "/problems", label: "Problems", icon: LayersIcon, matches: ["/problems", "/trending", "/validated", "/for-you"] },
  { href: "/clans", label: "Clans", icon: UsersIcon },
  { href: "/treasure-hunt", label: "Treasure Hunt", short: "Treasure", icon: GemIcon },
  { href: "/universe", label: "Problem Universe", short: "Universe", icon: OrbitIcon },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/settings", label: "Settings", icon: SlidersHorizontalIcon },
];

export function isActive(item: NavItem, pathname: string) {
  if (item.exact) return pathname === item.href;
  return [item.href, ...(item.matches ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
