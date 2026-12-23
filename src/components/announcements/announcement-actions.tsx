"use client";

import { EyeOff, Send, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/components/ui/use-action";
import { useRouter } from "@/i18n/navigation";
import {
  deleteAnnouncement,
  setAnnouncementStatus,
  type AnnouncementMessageKey,
} from "@/lib/announcements/actions";
import { ANNOUNCEMENTS_PATH } from "@/lib/announcements/filters";
import type { AnnouncementStatus } from "@/lib/domain";

type AnnouncementActionsProps = { id: string; title: string; status: AnnouncementStatus };

/** Publish or unpublish, and delete. Each asks first. */
export function AnnouncementActions({ id, title, status }: AnnouncementActionsProps) {
  const t = useTranslations("Announcements");
  const router = useRouter();
  const [dialog, setDialog] = useState<"publish" | "unpublish" | "delete" | null>(null);
  const { run, isPending, error, clearError } = useAction<AnnouncementMessageKey>((message) =>
    t(`messages.${message}`),
  );

  // Next.js keeps visited pages alive, so close when leaving.
  useLayoutEffect(() => () => setDialog(null), []);

  const open = (next: typeof dialog) => {
    clearError();
    setDialog(next);
  };
  const close = () => setDialog(null);
  const refresh = {
    inPlace: true,
    onSuccess: () => {
      setDialog(null);
      router.refresh();
    },
  };
  const cancel = (
    <Button variant="secondary" disabled={isPending} onClick={close}>
      {t("actions.cancel")}
    </Button>
  );
  const problem = (
    <div role="status" className="empty:hidden">
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {status === "draft" ? (
          <Button onClick={() => open("publish")}>
            <Send aria-hidden className="size-4" />
            {t("actions.publish")}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => open("unpublish")}>
            <EyeOff aria-hidden className="size-4" />
            {t("actions.unpublish")}
          </Button>
        )}
        <Button variant="danger" onClick={() => open("delete")}>
          <Trash2 aria-hidden className="size-4" />
          {t("actions.delete")}
        </Button>
      </div>

      {dialog === "publish" && (
        <Dialog
          title={t("publishDialog.title")}
          busy={isPending}
          onClose={close}
          actions={
            <>
              {cancel}
              <Button
                loading={isPending}
                onClick={() => run(() => setAnnouncementStatus(id, "published"), refresh)}
              >
                {t("actions.publish")}
              </Button>
            </>
          }
        >
          <p>{t("publishDialog.description")}</p>
          {problem}
        </Dialog>
      )}

      {dialog === "unpublish" && (
        <Dialog
          title={t("unpublishDialog.title")}
          busy={isPending}
          onClose={close}
          actions={
            <>
              {cancel}
              <Button
                loading={isPending}
                onClick={() => run(() => setAnnouncementStatus(id, "draft"), refresh)}
              >
                {t("actions.unpublish")}
              </Button>
            </>
          }
        >
          <p>{t("unpublishDialog.description")}</p>
          {problem}
        </Dialog>
      )}

      {dialog === "delete" && (
        <Dialog
          title={t("deleteDialog.title")}
          busy={isPending}
          onClose={close}
          actions={
            <>
              {cancel}
              <Button
                variant="danger"
                loading={isPending}
                onClick={() =>
                  run(() => deleteAnnouncement(id), {
                    inPlace: true,
                    onSuccess: () => router.replace(ANNOUNCEMENTS_PATH),
                  })
                }
              >
                {t("actions.delete")}
              </Button>
            </>
          }
        >
          <p className="wrap-anywhere">{t("deleteDialog.description", { title })}</p>
          {problem}
        </Dialog>
      )}
    </>
  );
}
