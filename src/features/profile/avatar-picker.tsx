"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlusIcon, RotateCcwIcon } from "lucide-react";
import { AVATAR_PRESETS } from "@/core/profile-rules";
import { Avatar } from "@/app/(shell)/(contained)/clans/avatar";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";

export function AvatarPicker({
  name,
  initialAvatarUrl,
  error,
  onAvatarChange,
}: {
  name: string;
  initialAvatarUrl: string | null;
  error?: string;
  onAvatarChange?: (url: string | null) => void;
}) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialAvatarUrl);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  function selectPreset(url: string) {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setUploadError(null);
    setAvatarUrl(url);
    setPreviewUrl(url);
    onAvatarChange?.(url);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const localPreview = URL.createObjectURL(file);
    objectUrlRef.current = localPreview;
    setPreviewUrl(localPreview);
    setUploading(true);

    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/profile/avatar/upload", {
        method: "POST",
        headers: { "x-upload-json": "1" },
        body,
      });
      const json = (await res.json()) as { ok: boolean; avatarUrl?: string; error?: string };
      if (!res.ok || !json.ok || !json.avatarUrl) {
        setUploadError(json.error ?? "Could not upload image.");
        setPreviewUrl(avatarUrl);
      } else {
        setAvatarUrl(json.avatarUrl);
        setPreviewUrl(json.avatarUrl);
        onAvatarChange?.(json.avatarUrl);
      }
    } catch {
      setUploadError("Upload failed. Please try again.");
      setPreviewUrl(avatarUrl);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid gap-4">
      <input type="hidden" name="avatarUrl" value={avatarUrl ?? ""} />
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={name || "Member"} url={previewUrl} size="lg" />
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              id="avatar-file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="sr-only"
            />
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <ImagePlusIcon className="size-4" />
              {uploading ? "Uploading…" : "Upload photo"}
            </Button>
            {avatarUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAvatarUrl(null);
                  setPreviewUrl(null);
                  onAvatarChange?.(null);
                }}
              >
                <RotateCcwIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">PNG, JPEG, WebP or GIF up to 2 MB — or choose an avatar preset below.</p>
        </div>
      </div>

      <div role="radiogroup" aria-label="Avatar presets" className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {AVATAR_PRESETS.map((preset) => {
          const selected = avatarUrl === preset.url;
          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`Choose ${preset.label} avatar`}
              onClick={() => selectPreset(preset.url)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center text-xs transition-colors",
                selected ? "border-brand bg-brand/10 font-semibold text-foreground" : "border-foreground/10 hover:bg-muted/60 text-muted-foreground",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preset.url} alt="" className="size-10 rounded-full" />
              <span className="truncate w-full">{preset.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

      {(uploadError || error) && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {uploadError ?? error}
        </p>
      )}
    </div>
  );
}
