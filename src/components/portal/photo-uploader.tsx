"use client";

import { Camera } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { StudentAvatar } from "@/components/students/student-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useAction } from "@/components/ui/use-action";
import { getPathname, useRouter } from "@/i18n/navigation";
import { uploadMyPhoto, type DocumentMessageKey } from "@/lib/documents/actions";
import {
  PHOTO_TYPES,
  photoFile,
  type DocumentErrorKey,
} from "@/lib/validation/document";

type PhotoUploaderProps = {
  name: string;
  /** The file name of the current photo, which changes with each new photo. */
  version: string | null;
};

/** Shows the current photo, previews a chosen one, and saves it on its own. */
export function PhotoUploader({ name, version }: PhotoUploaderProps) {
  const t = useTranslations("Portal.profile.photo");
  const tDocuments = useTranslations("Documents");
  const locale = useLocale();
  const router = useRouter();
  const { run, isPending } = useAction<DocumentMessageKey>((message) =>
    tDocuments(`messages.${message}`),
  );
  const [chosen, setChosen] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<DocumentErrorKey | null>(null);
  const [inputKey, setInputKey] = useState(0);

  // The address of a preview holds the file in memory until it is revoked.
  const previewUrl = useRef<string | null>(null);
  const showPreview = (url: string | null) => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = url;
    setPreview(url);
  };
  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  const current = version
    ? `${getPathname({ href: "/student/profile/photo", locale })}?v=${encodeURIComponent(version)}`
    : undefined;

  function choose(file: File | undefined) {
    setError(null);
    if (!file) {
      setChosen(null);
      showPreview(null);
      return;
    }
    const parsed = photoFile.safeParse(file);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message as DocumentErrorKey);
      setChosen(null);
      showPreview(null);
      return;
    }
    setChosen(file);
    showPreview(URL.createObjectURL(file));
  }

  function save() {
    if (!chosen) return;
    const form = new FormData();
    form.set("photo", chosen);
    run(() => uploadMyPhoto(form), {
      onSuccess: () => {
        setChosen(null);
        showPreview(null);
        setInputKey((key) => key + 1);
        router.refresh();
      },
    });
  }

  return (
    <Card>
      <CardHeader title={t("title")} />
      <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <figure className="flex shrink-0 flex-col items-center gap-2">
          {preview ? (
            // A local preview of the chosen file, which next/image cannot show.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt={t("preview")}
              className="size-28 rounded-sm border border-border object-cover"
            />
          ) : current ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current}
              alt={t("alt")}
              className="size-28 rounded-sm border border-border object-cover"
            />
          ) : (
            <div className="rounded-sm border border-border bg-primary-soft p-3">
              <StudentAvatar name={name} large />
            </div>
          )}
          <figcaption className="text-xs text-muted">
            {preview ? t("preview") : current ? t("current") : ""}
          </figcaption>
        </figure>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <FormField
            label={t("choose")}
            hint={t("description")}
            error={error ? tDocuments(`errors.${error}`) : undefined}
          >
            {(control) => (
              <Input
                key={inputKey}
                type="file"
                icon={Camera}
                accept={PHOTO_TYPES.join(",")}
                onChange={(event) => choose(event.target.files?.[0])}
                className="py-2 file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-primary"
                {...control}
              />
            )}
          </FormField>
          <div>
            <Button type="button" onClick={save} loading={isPending} disabled={!chosen}>
              {t("upload")}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
