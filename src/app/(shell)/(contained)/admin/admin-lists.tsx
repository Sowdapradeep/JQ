import { XIcon } from "lucide-react";
import { listInvites } from "@/core/invites";
import { listPickOptions } from "@/core/profiles";
import { Panel, SectionHeading } from "@/features/page/page-body";
import { getDb } from "@/server/db";
import { buttonVariants } from "@/ui/button";
import { Input } from "@/ui/input";
import { addInviteAction, addPickAction, removeInviteAction, removePickAction } from "./actions";

/** Who may sign in while the app runs invite-only (PRIVATE_BETA=1). */
export async function InvitesPanel({ adminId }: { adminId: string }) {
  const emails = (await listInvites(await getDb(), adminId)) ?? [];
  const inviteOnly = process.env.PRIVATE_BETA === "1";
  return (
    <Panel aria-labelledby="invites-heading">
      <SectionHeading id="invites-heading">Private test invites</SectionHeading>
      <p className="mt-2 text-[15px] text-muted-foreground">
        {inviteOnly
          ? "Invite-only is ON (PRIVATE_BETA=1): only these emails and admins can sign in."
          : "Invite-only is OFF: anyone can sign in. Set PRIVATE_BETA=1 to limit sign-in to this list."}
      </p>
      <form action={addInviteAction} className="mt-5 flex gap-2">
        <label htmlFor="invite-email" className="sr-only">
          Email to invite
        </label>
        <Input id="invite-email" name="email" type="email" required placeholder="name@example.com" className="h-11" />
        <button className={buttonVariants({ size: "sm" })}>Invite</button>
      </form>
      {emails.length > 0 && (
        <ul aria-label="Invited emails" className="mt-4 flex flex-wrap gap-2">
          {emails.map((e) => (
            <li key={e} className="flex items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-3 text-sm">
              {e}
              <form action={removeInviteAction.bind(null, e)}>
                <button aria-label={`Remove invite for ${e}`} className="flex size-6 items-center justify-center rounded-full hover:bg-card">
                  <XIcon className="size-3.5" aria-hidden="true" />
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** The skills and interests people pick during onboarding. */
export async function PickListsPanel() {
  const options = await listPickOptions(await getDb());
  const lists = [
    { kind: "skill" as const, title: "Skills", items: options.skills },
    { kind: "interest" as const, title: "Interests", items: options.interests },
  ];
  return (
    <Panel aria-labelledby="picks-heading">
      <SectionHeading id="picks-heading">Skills and interests</SectionHeading>
      <p className="mt-2 text-[15px] text-muted-foreground">What people pick during onboarding. Removing one also removes it from everyone who picked it.</p>
      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        {lists.map((list) => (
          <section key={list.kind} aria-label={list.title}>
            <h3 className="font-semibold">{list.title}</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {list.items.map((o) => (
                <li key={o.id} className="flex items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-3 text-sm">
                  {o.name}
                  <form action={removePickAction.bind(null, list.kind, o.id)}>
                    <button aria-label={`Remove ${o.name}`} className="flex size-6 items-center justify-center rounded-full hover:bg-card">
                      <XIcon className="size-3.5" aria-hidden="true" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <form action={addPickAction.bind(null, list.kind)} className="mt-3 flex gap-2">
              <label htmlFor={`add-${list.kind}`} className="sr-only">
                Add to {list.title}
              </label>
              <Input id={`add-${list.kind}`} name="name" required minLength={2} maxLength={40} placeholder={`Add to ${list.title.toLowerCase()}`} className="h-10" />
              <button className={buttonVariants({ variant: "outline", size: "sm" })}>Add</button>
            </form>
          </section>
        ))}
      </div>
    </Panel>
  );
}
