import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  RoadmapWorkspace,
  type RoadmapRecord,
} from "@/components/roadmap/roadmap-workspace";
import { requireUserForPage } from "@/lib/dal/auth";

export const dynamic = "force-dynamic";

export default async function RoadmapPage() {
  const { supabase, user } = await requireUserForPage();

  const { data } = await supabase
    .from("roadmaps")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <div className="space-y-4">
      <Link href="/dashboard">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workspace
        </Button>
      </Link>

      <RoadmapWorkspace initialRoadmaps={(data ?? []) as RoadmapRecord[]} />
    </div>
  );
}
