import { Construction } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import type { PageKey } from "@/config/navigation";

export async function getPageMetadata(page: PageKey): Promise<Metadata> {
  const t = await getTranslations("Navigation");
  return { title: t(page) };
}

/** Temporary content for routes that are implemented in later phases. */
export function PlaceholderPage({ page }: { page: PageKey }) {
  const t = useTranslations("Navigation");
  const tPlaceholder = useTranslations("Placeholder");

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title={t(page)}
        actions={<Badge tone="info">{tPlaceholder("badge")}</Badge>}
      />
      <Card>
        <EmptyState
          icon={Construction}
          title={tPlaceholder("title")}
          description={tPlaceholder("description")}
        />
      </Card>
    </div>
  );
}
