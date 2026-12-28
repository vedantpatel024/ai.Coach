import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ResumeAnalyzer,
  type ResumeAnalysisRecord,
} from "@/components/resume/resume-analyzer";
import { requireUserForPage } from "@/lib/dal/auth";

export const dynamic = "force-dynamic";

export default async function ResumePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { supabase, user } = await requireUserForPage();
  await searchParams;

  const { data } = await supabase
    .from("resume_analyses")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(15);

  return (
    <div className="space-y-4">
      <Link href="/dashboard">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workspace
        </Button>
      </Link>

      <ResumeAnalyzer
        initialAnalyses={(data ?? []) as ResumeAnalysisRecord[]}
      />
    </div>
  );
}
