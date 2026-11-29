import { ArrowUpRightIcon, FileTextIcon, LinkIcon } from "lucide-react";
import type { AttachmentView } from "@/core/attachments";
import { formatSize } from "@/app/(shell)/(contained)/lib/format";

/** Read-only view on the Problem page: images shown, documents downloadable, links clickable. */
export function AttachmentList({ problemId, attachments }: { problemId: string; attachments: AttachmentView[] }) {
  const href = (a: AttachmentView) => (a.kind === "link" ? a.url! : `/problems/${problemId}/attachments/${a.id}`);
  const images = attachments.filter((a) => a.kind === "file" && a.contentType?.startsWith("image/"));
  const rest = attachments.filter((a) => !images.includes(a));

  return (
    <div className="grid gap-5">
      {images.length > 0 && (
        <ul aria-label="Screenshots" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((a) => (
            <li key={a.id} className="group">
              <a href={href(a)} target="_blank" rel="noopener" className="block overflow-hidden rounded-2xl bg-muted ring-1 ring-foreground/10">
                {/* eslint-disable-next-line @next/next/no-img-element -- served by our own route, sizes unknown */}
                <img
                  src={href(a)}
                  alt={a.name}
                  className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  loading="lazy"
                />
              </a>
              <p className="mt-2 truncate font-mono text-[11px] text-muted-foreground">{a.name}</p>
            </li>
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <ul aria-label="Documents and links" className="grid gap-2 sm:grid-cols-2">
          {rest.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 transition-colors hover:bg-muted">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-card">
                  {a.kind === "link" ? (
                    <LinkIcon className="size-4 text-brand" aria-hidden="true" />
                  ) : (
                    <FileTextIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  )}
                </span>
                <a
                  href={href(a)}
                  target={a.kind === "link" ? "_blank" : undefined}
                  rel={a.kind === "link" ? "noopener nofollow" : undefined}
                  className="truncate text-sm font-medium underline-offset-4 hover:text-brand hover:underline"
                >
                  {a.name}
                </a>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-muted-foreground">
                {a.kind === "link" ? new URL(a.url!).hostname : formatSize(a.size ?? 0)}
                {a.kind === "link" && <ArrowUpRightIcon className="size-3" aria-hidden="true" />}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
