import { getAuthenticatedUser } from "@/lib/dal/auth";
import type { ProfileInput, UserProfile } from "@/lib/validations/profile";

export async function getUserProfile(): Promise<UserProfile | null> {
  const auth = await getAuthenticatedUser();
  if (!auth) return null;

  const { supabase, user } = auth;
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Failed to load profile");
  }

  if (!data) {
    return {
      user_id: user.id,
      display_name:
        (user.user_metadata?.display_name as string | undefined) ?? "",
      education: "",
      experience_level: "entry",
      skills: [],
      target_role: "",
      preferred_region: "",
      weekly_hours: 10,
      career_goals: "",
    };
  }

  return data as UserProfile;
}

export async function upsertUserProfile(
  input: ProfileInput
): Promise<UserProfile> {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    throw new Error("UNAUTHORIZED");
  }

  const { supabase, user } = auth;
  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        user_id: user.id,
        ...input,
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error || !data) {
    throw new Error("Failed to save profile");
  }

  return data as UserProfile;
}

export async function deleteUserProfile(): Promise<void> {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    throw new Error("UNAUTHORIZED");
  }

  const { supabase, user } = auth;
  const { error } = await supabase
    .from("profiles")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    throw new Error("Failed to delete profile");
  }
}
