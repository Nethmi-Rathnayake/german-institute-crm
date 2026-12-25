"use client";

import { Download, Eye, FileText, RefreshCw } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { formatSize, SlipViewer } from "@/components/payments/slip-viewer";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/components/ui/use-action";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";
import { getPathname, useRouter } from "@/i18n/navigation";
import { replaceDocument, type DocumentMessageKey } from "@/lib/documents/actions";
import type { MyDocument } from "@/lib/documents/types";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_TYPES,
  documentFile,
  isSingleCategory,
  type DocumentErrorKey,
} from "@/lib/validation/document";

/** The student's documents by category, each to open, download or replace. */
export function MyDocuments({ documents }: { documents: MyDocument[] }) {
  const t = useTranslations("Documents");

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {DOCUMENT_CATEGORIES.map((category) => {
        const own = documents.filter((document) => document.category === category);
        return (
          <Card key={category}>
            <CardHeader title={t(`categories.${category}`)} />
            <CardContent>
              {own.length === 0 ? (
                <p className="text-sm text-muted">{t("empty")}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {own.map((document) => (
                    <DocumentRow key={document.id} document={document} />
                  ))}
                </ul>
              )}
              {isSingleCategory(category) && own.length > 0 && (
                <p className="mt-3 text-xs text-muted">{t("singleNote")}</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function DocumentRow({ document }: { document: MyDocument }) {
  const t = useTranslations("Documents");
  const format = useFormatter();
  const locale = useLocale();
  const [isReplacing, setIsReplacing] = useState(false);
  const href = `/student/documents/${document.id}/file`;
  const downloadHref = `${getPathname({ href, locale })}?download=1`;

  return (
    <li className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-start gap-3">
        <FileText aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.5} />
        <div className="min-w-0 flex-1">
          {document.title && <p className="font-semibold wrap-anywhere">{document.title}</p>}
          <p className="text-sm wrap-anywhere">
            {document.fileName}
            {document.fileSize !== null && ` · ${formatSize(document.fileSize, format)}`}
          </p>
          <p className="text-xs text-muted">
            {t("uploadedOn", {
              date: format.dateTime(new Date(document.uploadedAt), {
                dateStyle: "medium",
                timeZone: INSTITUTE_TIME_ZONE,
              }),
            })}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <SlipViewer
          slip={{
            href,
            name: document.fileName,
            type: document.fileType,
            size: document.fileSize,
            title: t("viewTitle"),
            alt: t("alt", { name: document.fileName }),
          }}
        >
          {(open) => (
            <button
              type="button"
              onClick={open}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <Eye aria-hidden className="size-4" />
              {t("view")}
            </button>
          )}
        </SlipViewer>
        <a href={downloadHref} className={buttonClasses({ variant: "secondary", size: "sm" })}>
          <Download aria-hidden className="size-4" />
          {t("download")}
        </a>
        <button
          type="button"
          onClick={() => setIsReplacing(true)}
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <RefreshCw aria-hidden className="size-4" />
          {t("replace")}
        </button>
      </div>
      {isReplacing && (
        <ReplaceDialog document={document} onClose={() => setIsReplacing(false)} />
      )}
    </li>
  );
}

function ReplaceDialog({ document, onClose }: { document: MyDocument; onClose: () => void }) {
  const t = useTranslations("Documents");
  const router = useRouter();
  const { run, isPending, error, clearError } = useAction<DocumentMessageKey>(
    (message) => t(`messages.${message}`),
  );
  const [fileError, setFileError] = useState<DocumentErrorKey | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    const form = new FormData(event.currentTarget);
    const file = documentFile.safeParse(form.get("file"));
    if (!file.success) {
      setFileError(file.error.issues[0].message as DocumentErrorKey);
      return;
    }
    setFileError(null);
    form.set("id", document.id);
    run(() => replaceDocument(form), {
      inPlace: true,
      onSuccess: () => {
        onClose();
        router.refresh();
      },
    });
  }

  return (
    <Dialog
      title={t("replaceTitle")}
      onClose={onClose}
      busy={isPending}
      actions={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={`replace-${document.id}`} loading={isPending}>
            {t("replaceSubmit")}
          </Button>
        </>
      }
    >
      <form id={`replace-${document.id}`} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormField
          label={t("file")}
          hint={`${t("replaceHint", { name: document.fileName })} ${t("fileHint")}`}
          error={fileError ? t(`errors.${fileError}`) : undefined}
          required
        >
          {(control) => (
            <Input
              type="file"
              name="file"
              accept={Object.keys(DOCUMENT_TYPES).join(",")}
              className="py-2 file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-primary"
              {...control}
            />
          )}
        </FormField>
        <div role="status" className="empty:hidden">
          {error && <Notice tone="error">{error}</Notice>}
        </div>
      </form>
    </Dialog>
  );
}
