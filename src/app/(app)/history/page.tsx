import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HistoryList } from "@/components/history/history-list";
import { requireUserForPage } from "@/lib/dal/auth";
import { listHistoryItems } from "@/lib/dal/history";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const { supabase, user } = await requireUserForPage();
  const items = await listHistoryItems(supabase, user.id, { limit: 40 });

  return (
    <div className="space-y-4">
      <Link href="/dashboard">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workspace
        </Button>
      </Link>

      <HistoryList initialItems={items} />
    </div>
  );
}
