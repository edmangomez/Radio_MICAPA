"use client";

import { useState, type ChangeEvent } from "react";
import { ClientApiError, uploadMediaFile } from "@/lib/admin-client";

interface FileUploadFieldProps {
  id: string;
  label: string;
  folder: "images" | "audio";
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  required?: boolean;
}

export function FileUploadField({
  id,
  label,
  folder,
  value,
  onChange,
  placeholder,
  required = false
}: FileUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept =
    folder === "images"
      ? "image/jpeg,image/png,image/webp"
      : "audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a";

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      return;
    }

    setError(null);
    try {
      setUploading(true);
      const uploaded = await uploadMediaFile(file, folder);
      onChange(uploaded.url);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError(err.message);
      } else {
        setError("Error al subir el archivo.");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-micapa-navy">
        {label}
      </label>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            placeholder ||
            (folder === "images"
              ? "/api/v1/media/images/... o https://..."
              : "/api/v1/media/audio/... o https://...")
          }
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-micapa-navy focus:border-micapa-blue focus:outline-none focus:ring-2 focus:ring-micapa-blue/30"
        />

        <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-4 text-xs font-semibold text-micapa-navy hover:bg-slate-100">
          <span>{uploading ? "Subiendo..." : folder === "images" ? "Subir imagen" : "Subir audio"}</span>
          <input
            type="file"
            accept={accept}
            disabled={uploading}
            onChange={(e) => void handleFileChange(e)}
            className="sr-only"
          />
        </label>

        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            Quitar
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      {value && folder === "images" ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
          <img
            src={value}
            alt="Vista previa"
            className="max-h-36 rounded-lg object-contain"
          />
        </div>
      ) : null}

      {value && folder === "audio" ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
          <audio controls preload="none" src={value} className="w-full" />
        </div>
      ) : null}
    </div>
  );
}
