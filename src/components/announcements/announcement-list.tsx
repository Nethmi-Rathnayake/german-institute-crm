import { Megaphone, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { LoadError } from "@/components/load-error";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import {
  ANNOUNCEMENTS_PATH,
  hasAnnouncementFilters,
  PAGE_SIZE,
  toAnnouncementQuery,
  type AnnouncementFilters as Filters,
} from "@/lib/announcements/filters";
import { getAnnouncements } from "@/lib/announcements/queries";
import type { AnnouncementList as AnnouncementListData } from "@/lib/announcements/types";
import { AnnouncementFilters } from "./announcement-filters";
import { AnnouncementStatusTabs } from "./announcement-status-tabs";
import { AnnouncementTable } from "./announcement-table";

export async function AnnouncementList({ filters }: { filters: Filters }) {
  const list = await getAnnouncements(filters);
  return list ? <Content list={list} filters={filters} /> : <LoadError module="Announcements" />;
}

function Content({ list, filters }: { list: AnnouncementListData; filters: Filters }) {
  const t = useTranslations("Announcements");

  return (
    <div className="flex flex-col gap-4">
      <AnnouncementFilters filters={filters} />
      <Card>
        <div className="px-4 pt-1">
          <AnnouncementStatusTabs
            filters={filters}
            counts={{ draft: list.drafts, published: list.published }}
          />
        </div>
        {list.items.length > 0 ? (
          <>
            <AnnouncementTable announcements={list.items} />
            <Pagination
              page={list.page}
              pageSize={PAGE_SIZE}
              matches={list.matches}
              getHref={(page) => `${ANNOUNCEMENTS_PATH}${toAnnouncementQuery({ ...filters, page })}`}
            />
          </>
        ) : hasAnnouncementFilters(filters) ? (
          <EmptyState
            icon={SearchX}
            title={t("noMatches.title")}
            description={t("noMatches.description")}
            action={
              <ButtonLink href={ANNOUNCEMENTS_PATH} variant="secondary">
                {t("filters.reset")}
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            icon={Megaphone}
            title={t("empty.title")}
            description={t("empty.description")}
            action={<ButtonLink href={`${ANNOUNCEMENTS_PATH}/new`}>{t("new")}</ButtonLink>}
          />
        )}
      </Card>
    </div>
  );
}
