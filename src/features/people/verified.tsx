import { BadgeCheckIcon } from "lucide-react";

/** Shown on verified accounts (companies, NGOs, known people) in place of "Member". */
export function VerifiedLabel() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <BadgeCheckIcon className="size-3.5 text-[#8b6cff]" aria-hidden="true" /> Verified account
    </span>
  );
}
