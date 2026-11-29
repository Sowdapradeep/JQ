"use client";

import { CameraIcon } from "lucide-react";
import { AVATAR_LIMITS } from "@/core/clan-rules";

/** For the Owner: pick an image and it uploads at once. */
export function AvatarForm({ slug }: { slug: string }) {
  return (
    <form action={`/clans/${slug}/avatar/upload`} method="post" encType="multipart/form-data">
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-sm text-white hover:bg-white/15">
        <CameraIcon className="size-4" aria-hidden="true" /> Change picture
        <input
          type="file"
          name="file"
          accept={AVATAR_LIMITS.types.join(",")}
          className="sr-only"
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        />
      </label>
    </form>
  );
}
