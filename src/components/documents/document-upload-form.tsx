"use client";

import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input, Select } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/components/ui/use-action";
import { useRouter } from "@/i18n/navigation";
import { addDocument, type DocumentMessageKey } from "@/lib/documents/actions";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_TYPES,
  documentFile,
  documentSchema,
  isSingleCategory,
  type DocumentCategory,
  type DocumentErrorKey,
} from "@/lib/validation/document";

type Errors = Partial<Record<"category" | "file" | "title", DocumentErrorKey>>;

/** Adds a document. A category that holds one document and has it already is not offered. */
export function DocumentUploadForm({ present }: { present: DocumentCategory[] }) {
  const t = useTranslations("Documents");
  const router = useRouter();
  const { run, isPending, error, clearError } = useAction<DocumentMessageKey>(
    (message) => t(`messages.${message}`),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [formKey, setFormKey] = useState(0);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    const form = new FormData(event.currentTarget);
    const file = documentFile.safeParse(form.get("file"));
    const fields = documentSchema.safeParse({
      category: form.get("category"),
      title: form.get("title") ?? "",
    });
    const found: Errors = {};
    if (!file.success) found.file = file.error.issues[0].message as DocumentErrorKey;
    if (!fields.success) {
      for (const issue of fields.error.issues) {
        const name = issue.path[0] as keyof Errors;
        found[name] ??= issue.message as DocumentErrorKey;
      }
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    run(() => addDocument(form), {
      inPlace: true,
      onSuccess: () => {
        setFormKey((key) => key + 1);
        router.refresh();
      },
    });
  }

  const message = (name: keyof Errors) => (errors[name] ? t(`errors.${errors[name]}`) : undefined);

  return (
    <Card>
      <CardHeader title={t("upload")} />
      <CardContent>
        <form
          key={formKey}
          noValidate
          method="post"
          encType="multipart/form-data"
          onSubmit={handleSubmit}
          className="grid gap-5 sm:grid-cols-2"
        >
          <FormField label={t("category")} error={message("category")} required>
            {(control) => (
              <Select name="category" defaultValue="" {...control}>
                <option value="">{t("chooseCategory")}</option>
                {DOCUMENT_CATEGORIES.map((category) => {
                  const taken = isSingleCategory(category) && present.includes(category);
                  return (
                    <option key={category} value={category} disabled={taken}>
                      {t(`categories.${category}`)}
                    </option>
                  );
                })}
              </Select>
            )}
          </FormField>
          <FormField label={t("titleLabel")} hint={t("titleHint")} error={message("title")}>
            {(control) => <Input name="title" maxLength={100} autoComplete="off" {...control} />}
          </FormField>
          <div className="sm:col-span-2">
            <FormField label={t("file")} hint={t("fileHint")} error={message("file")} required>
              {(control) => (
                <Input
                  type="file"
                  name="file"
                  icon={Upload}
                  accept={Object.keys(DOCUMENT_TYPES).join(",")}
                  className="py-2 file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-primary"
                  {...control}
                />
              )}
            </FormField>
          </div>
          <div className="flex flex-col gap-3 sm:col-span-2">
            <div role="status" className="empty:hidden">
              {error && <Notice tone="error">{error}</Notice>}
            </div>
            <div>
              <Button type="submit" loading={isPending}>
                {t("submit")}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
