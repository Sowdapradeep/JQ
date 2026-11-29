import { getSolutionFile, solutionProblemId } from "@/core/solutions";
import { getDb } from "@/server/db";
import { getStorage } from "@/server/storage";

/** Solutions are public like their Problems; bytes stream through our server, never straight from storage. */
export async function GET(_request: Request, { params }: RouteContext<"/problems/[id]/solutions/[solutionId]/files/[fileId]">) {
  const { id, solutionId, fileId } = await params;
  const db = await getDb();
  const [file, problemId] = await Promise.all([getSolutionFile(db, solutionId, fileId), solutionProblemId(db, solutionId)]);
  if (!file || problemId !== id) return new Response("Not found", { status: 404 });
  const bytes = await getStorage().get(file.storageKey);
  if (!bytes) return new Response("Not found", { status: 404 });

  const disposition = file.contentType.startsWith("image/") ? "inline" : "attachment";
  const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Response(body, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `${disposition}; filename="${file.name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
