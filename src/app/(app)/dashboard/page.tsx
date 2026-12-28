import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { listHistoryItems } from "@/lib/dal/history";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const auth = await getAuthenticatedUser();
  const recentItems = auth
    ? await listHistoryItems(auth.supabase, auth.user.id, { limit: 5 })
    : [];

  return <DashboardView recentItems={recentItems} />;
}
