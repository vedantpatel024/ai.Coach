import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CoverLetterWorkspace,
  type CoverLetterRecord,
} from "@/components/cover-letter/cover-letter-workspace";
import { requireUserForPage } from "@/lib/dal/auth";

export const dynamic = "force-dynamic";

export default async function CoverLetterPage() {
  const { supabase, user } = await requireUserForPage();

  const { data } = await supabase
    .from("cover_letters")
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

      <CoverLetterWorkspace
        initialLetters={(data ?? []) as CoverLetterRecord[]}
      />
    </div>
  );
}
