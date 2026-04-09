/**
 * New recording upload page — Hoʻopaʻa Hou
 *
 * Client Component for file selection and form interaction.
 * The actual file upload goes directly to Supabase Storage from the browser
 * to avoid proxying large media files through the Next.js server.
 *
 * Phase 1: basic metadata + file upload.
 * Phase 2: add participant selection, wahi pana linking, consent workflow.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { AccessLevel, MediaType } from "@/lib/types/database";

const ACCESS_OPTIONS: { value: AccessLevel; label: string; description: string }[] = [
  {
    value: "akea",
    label: "Akea — Public",
    description: "Visible to everyone, no account required.",
  },
  {
    value: "kaiaulu",
    label: "Kaiāulu — Community",
    description: "Authenticated community members only.",
  },
  {
    value: "ohana",
    label: "ʻOhana — Family",
    description: "Specific family lineages only. Kahu assigns access.",
  },
  {
    value: "kapu",
    label: "Kapu — Sacred/Restricted",
    description: "Kahu only, by specific cultural protocol.",
  },
];

export default function NewRecordingPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [hawaiianTitle, setHawaiianTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mediaType, setMediaType] = useState<MediaType>("audio");
  const [accessLevel, setAccessLevel] = useState<AccessLevel>("kaiaulu");
  const [recordedAt, setRecordedAt] = useState("");
  const [recordedLocation, setRecordedLocation] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setError("Please select a media file to upload.");
      return;
    }
    setError(null);
    setUploading(true);

    const supabase = createClient();

    // Get the current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Session expired. Please sign in again.");
      setUploading(false);
      return;
    }

    // Build a deterministic storage path: recordings/<user-id>/<timestamp>-<filename>
    const ext = file.name.split(".").pop() ?? "bin";
    const timestamp = Date.now();
    const storagePath = `recordings/${user.id}/${timestamp}.${ext}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(storagePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      setError(`Upload failed: ${uploadError.message}`);
      setUploading(false);
      return;
    }

    setUploadProgress(50);

    // Insert the recording row — Supabase RLS ensures only the uploader can do this
    const { data: recording, error: insertError } = await supabase
      .from("recordings")
      .insert({
        title,
        hawaiian_title: hawaiianTitle || null,
        description: description || null,
        media_type: mediaType,
        storage_path: storagePath,
        original_filename: file.name,
        file_size_bytes: file.size,
        mime_type: file.type,
        recorded_at: recordedAt ? new Date(recordedAt).toISOString() : null,
        recorded_location: recordedLocation || null,
        access_level: accessLevel,
        uploaded_by: user.id,
        is_archived: false,
      })
      .select("id")
      .single();

    if (insertError) {
      setError(`Could not save recording metadata: ${insertError.message}`);
      setUploading(false);
      return;
    }

    setUploadProgress(100);
    router.push(`/dashboard/recordings/${recording.id}`);
  }

  return (
    <div lang="en" className="mx-auto max-w-2xl">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-500">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/dashboard/recordings" className="hover:text-kai-600">
              Nā Hoʻopaʻa Leo
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gray-900 font-medium">New Recording</li>
        </ol>
      </nav>

      <h1 className="text-2xl font-bold text-gray-900">
        Hoʻopaʻa Hou —{" "}
        <span className="font-normal text-gray-500">New Recording</span>
      </h1>

      <form
        onSubmit={handleSubmit}
        className="mt-8 space-y-6 rounded-xl border border-gray-200 bg-white p-8 shadow-sm"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-lehua-200 bg-lehua-50 px-4 py-3 text-sm text-lehua-800"
          >
            {error}
          </div>
        )}

        {/* Title */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-gray-700"
          >
            Title (English) <span className="text-lehua-600">*</span>
          </label>
          <input
            id="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
            placeholder="e.g. Interview with Auntie Lani — Fishing Traditions"
          />
        </div>

        {/* Hawaiian title */}
        <div>
          <label
            htmlFor="hawaiianTitle"
            className="block text-sm font-medium text-gray-700"
          >
            Hawaiian Title{" "}
            <span className="text-gray-400 font-normal">(ʻŌlelo Hawaiʻi)</span>
          </label>
          <input
            id="hawaiianTitle"
            type="text"
            value={hawaiianTitle}
            onChange={(e) => setHawaiianTitle(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
            placeholder="Inoa Hawaiʻi (if applicable)"
            lang="haw"
          />
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-gray-700"
          >
            Description
          </label>
          <textarea
            id="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
            placeholder="Brief description of the recording content and context."
          />
        </div>

        {/* Media type */}
        <fieldset>
          <legend className="block text-sm font-medium text-gray-700">
            Media Type
          </legend>
          <div className="mt-2 flex gap-4">
            {(["audio", "video"] as MediaType[]).map((type) => (
              <label key={type} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="mediaType"
                  value={type}
                  checked={mediaType === type}
                  onChange={() => setMediaType(type)}
                  className="text-kai-600 focus:ring-kai-500"
                />
                <span className="capitalize text-gray-700">{type}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Date and location */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="recordedAt"
              className="block text-sm font-medium text-gray-700"
            >
              Date Recorded
            </label>
            <input
              id="recordedAt"
              type="date"
              value={recordedAt}
              onChange={(e) => setRecordedAt(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
            />
          </div>
          <div>
            <label
              htmlFor="recordedLocation"
              className="block text-sm font-medium text-gray-700"
            >
              Location
            </label>
            <input
              id="recordedLocation"
              type="text"
              value={recordedLocation}
              onChange={(e) => setRecordedLocation(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
              placeholder="e.g. Hāna, Maui"
            />
          </div>
        </div>

        {/* Access level */}
        <fieldset>
          <legend className="block text-sm font-medium text-gray-700">
            Access Level <span className="text-lehua-600">*</span>
          </legend>
          <p className="mt-0.5 text-xs text-gray-500">
            Who should be able to access this recording? Consult your Kahu if
            unsure.
          </p>
          <div className="mt-3 space-y-2">
            {ACCESS_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3 hover:bg-gray-50 has-[:checked]:border-kai-400 has-[:checked]:bg-kai-50"
              >
                <input
                  type="radio"
                  name="accessLevel"
                  value={opt.value}
                  checked={accessLevel === opt.value}
                  onChange={() => setAccessLevel(opt.value)}
                  className="mt-0.5 text-kai-600 focus:ring-kai-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-800">
                    {opt.label}
                  </span>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {opt.description}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </fieldset>

        {/* File upload */}
        <div>
          <label
            htmlFor="file"
            className="block text-sm font-medium text-gray-700"
          >
            Media File <span className="text-lehua-600">*</span>
          </label>
          <p className="mt-0.5 text-xs text-gray-500">
            Accepted: mp3, wav, m4a, ogg, mp4, mov, webm. Max 2 GB.
          </p>
          <input
            id="file"
            type="file"
            accept="audio/*,video/*"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-2 block w-full text-sm text-gray-500 file:mr-4 file:rounded-lg file:border-0 file:bg-kai-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-kai-700 hover:file:bg-kai-100"
          />
          {file && (
            <p className="mt-1 text-xs text-gray-500">
              Selected: {file.name} (
              {(file.size / 1024 / 1024).toFixed(1)} MB)
            </p>
          )}
        </div>

        {/* Progress */}
        {uploading && uploadProgress > 0 && (
          <div
            role="progressbar"
            aria-valuenow={uploadProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full rounded-full bg-gray-200"
          >
            <div
              className="h-2 rounded-full bg-kai-500 transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          <Link
            href="/dashboard/recordings"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={uploading}
            className="rounded-lg bg-kai-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-kai-700 focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {uploading ? "Uploading…" : "Save Recording"}
          </button>
        </div>
      </form>
    </div>
  );
}
