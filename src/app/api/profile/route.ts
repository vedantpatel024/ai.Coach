import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import {
  deleteUserProfile,
  getUserProfile,
  upsertUserProfile,
} from "@/lib/dal/profile";
import { profileSchema } from "@/lib/validations/profile";

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const profile = await getUserProfile();
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: "Unable to load profile." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid profile data",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const profile = await upsertUserProfile(parsed.data);
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: "Unable to save profile." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await deleteUserProfile();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete profile." },
      { status: 500 }
    );
  }
}
