"use client";

import { EllipsisVertical, Eye, Pencil, TrendingUp, UserCheck, UserX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Dropdown } from "@/components/ui/dropdown";
import { MenuButton, MenuLink } from "@/components/ui/menu-item";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/components/ui/use-action";
import { useRouter } from "@/i18n/navigation";
import type { StudentStatus } from "@/lib/domain";
import { setStudentStatus, type StudentMessageKey } from "@/lib/students/actions";
import { capitalizeName } from "@/lib/names";

type StudentActionsProps = {
  student: { id: string; fullName: string; status: StudentStatus };
  /** On the profile page, which has its own buttons for editing. */
  isProfile?: boolean;
};

export function StudentActions({ student, isProfile = false }: StudentActionsProps) {
  const t = useTranslations("Students");
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const { run, isPending, error, clearError } = useAction<StudentMessageKey>((message) =>
    t(`messages.${message}`),
  );
  const { id, status } = student;
  const name = capitalizeName(student.fullName);

  // Next.js keeps visited pages alive, so close when leaving.
  useLayoutEffect(() => () => setIsConfirming(false), []);

  const changeStatus = (next: StudentStatus) =>
    run(() => setStudentStatus(id, next), {
      inPlace: isConfirming,
      onSuccess: () => {
        setIsConfirming(false);
        router.refresh();
      },
    });

  return (
    <>
      <Dropdown
        label={t("actions.menu", { name })}
        triggerClassName={isProfile ? "border border-white text-white hover:bg-white/15" : ""}
        trigger={<EllipsisVertical aria-hidden className="size-5" />}
      >
        <div className="p-2 text-foreground">
          {!isProfile && (
            <>
              <MenuLink icon={Eye} label={t("actions.view")} href={`/admin/students/${id}`} />
              <MenuLink
                icon={Pencil}
                label={t("actions.edit")}
                href={`/admin/students/${id}/edit`}
              />
            </>
          )}
          <MenuLink
            icon={TrendingUp}
            label={t("actions.progress")}
            href={`/admin/progress/${id}`}
          />
          {status === "inactive" ? (
            <MenuButton
              icon={UserCheck}
              label={t("actions.activate")}
              onClick={() => changeStatus("active")}
            />
          ) : (
            <MenuButton
              icon={UserX}
              label={t("actions.deactivate")}
              isDanger
              onClick={() => {
                clearError();
                setIsConfirming(true);
              }}
            />
          )}
        </div>
      </Dropdown>

      {isConfirming && (
        <Dialog
          title={t("deactivateDialog.title", { name })}
          busy={isPending}
          onClose={() => setIsConfirming(false)}
          actions={
            <>
              <Button
                variant="secondary"
                disabled={isPending}
                onClick={() => setIsConfirming(false)}
              >
                {t("actions.cancel")}
              </Button>
              <Button variant="danger" loading={isPending} onClick={() => changeStatus("inactive")}>
                {t("actions.deactivate")}
              </Button>
            </>
          }
        >
          <p>{t("deactivateDialog.description")}</p>
          <div role="status" className="empty:hidden">
            {error && <Notice tone="error">{error}</Notice>}
          </div>
        </Dialog>
      )}
    </>
  );
}
