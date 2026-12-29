import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

export class UnauthorizedError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export const getAuthenticatedUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return { supabase, user };
});

export async function getOptionalUser(): Promise<User | null> {
  const auth = await getAuthenticatedUser();
  return auth?.user ?? null;
}

export async function requireUser() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    throw new UnauthorizedError();
  }
  return auth;
}

export async function requireUserForPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login");
  }
  return auth;
}
