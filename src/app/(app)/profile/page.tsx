import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUserForPage } from "@/lib/dal/auth";
import { getUserProfile } from "@/lib/dal/profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  await requireUserForPage();
  const profile = await getUserProfile();

  return (
    <div className="space-y-6">
      <Link href="/dashboard">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workspace
        </Button>
      </Link>

      {profile && <ProfileForm initialProfile={profile} />}
    </div>
  );
}
