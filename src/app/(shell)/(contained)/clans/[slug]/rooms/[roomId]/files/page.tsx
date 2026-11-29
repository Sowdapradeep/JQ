import { Suspense } from "react";
import { FileTextIcon, FolderOpenIcon, UploadIcon } from "lucide-react";
import { pages } from "@/config/pages";
import { ACCEPT_FILE_TYPES, FILE_ERRORS, FILE_LIMITS, type FileErrorCode } from "@/core/file-rules";
import { listFiles } from "@/core/files";
import { PageBody, Panel } from "@/features/page/page-body";
import { PageHeroSkeleton } from "@/features/page/page-hero";
import { formatDate } from "@/features/problems/labels";
import { formatSize } from "@/app/(shell)/(contained)/lib/format";
import { EmptyState } from "@/ui/layout";
import { primaryButton } from "../../../../button-styles";
import { loadRoom, RoomHeader } from "../room-shell";
import { DeleteFileButton } from "./file-list";

type Props = PageProps<"/clans/[slug]/rooms/[roomId]/files">;

async function Files({ params, searchParams }: Props) {
  const [{ slug, roomId }, { error }] = await Promise.all([params, searchParams]);
  const { db, user, room, base, here } = await loadRoom(slug, roomId, "files");
  const files = (await listFiles(db, user.id, roomId)) ?? [];
  // Only a known code becomes a message, so a crafted link cannot put its own words on this page.
  const message = typeof error === "string" && error in FILE_ERRORS ? FILE_ERRORS[error as FileErrorCode] : null;
  // The uploader or the Clan Owner may delete; the core enforces it, this only decides who sees the button.
  const canDelete = (uploaderId: string | undefined) => uploaderId === user.id || room.clan.ownerId === user.id;
  const copy = pages.room;

  return (
    <>
      <RoomHeader room={room} base={base} current="files" />
      <PageBody className="grid gap-6 lg:py-10">
        <form
          action={`${here}/upload`}
          method="post"
          encType="multipart/form-data"
          className="flex flex-wrap items-end justify-between gap-4 rounded-[28px] border-2 border-dashed border-foreground/15 p-6 sm:p-8"
        >
          <div className="grid gap-2">
            <label htmlFor="file" className="flex items-center gap-2 font-display text-xl font-black tracking-tight">
              <UploadIcon className="size-5 text-brand" aria-hidden="true" />
              <span>{copy.shareFile}</span>
            </label>
            <input
              id="file"
              name="file"
              type="file"
              required
              accept={ACCEPT_FILE_TYPES}
              className="block text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-foreground file:px-4 file:py-2 file:text-sm file:font-medium file:text-background"
            />
            <p className="font-mono text-[11px] text-muted-foreground">
              Images, PDFs, text, CSV or Office documents, up to {FILE_LIMITS.maxBytes / 1024 / 1024} MB.
            </p>
          </div>
          <button className={primaryButton}>Upload</button>
          {message && (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              {message}
            </p>
          )}
        </form>

        {files.length === 0 ? (
          <EmptyState icon={<FolderOpenIcon />} title={copy.noFiles} description={copy.noFilesBody} />
        ) : (
          <Panel as="div" className="p-2 sm:p-3">
            <ul aria-label="Files" className="divide-y divide-foreground/10">
              {files.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-4 rounded-2xl px-4 py-4 transition-colors hover:bg-muted/50">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <FileTextIcon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <a href={`${here}/${f.id}`} className="font-semibold underline-offset-4 hover:text-brand hover:underline">
                      {f.name}
                    </a>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {formatSize(f.size)} · {f.uploader?.name ?? "Someone"} · {formatDate(f.createdAt)}
                    </p>
                  </div>
                  {canDelete(f.uploader?.id) && <DeleteFileButton file={f} returnTo={here} />}
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </PageBody>
    </>
  );
}

export default function FilesPage(props: Props) {
  return (
    <Suspense fallback={<PageHeroSkeleton size="md" />}>
      <Files {...props} />
    </Suspense>
  );
}
