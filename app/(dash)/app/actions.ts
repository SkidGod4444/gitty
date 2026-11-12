"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

import { createShare, getRepo, revokeShare } from "@/lib/server/shares";

export type CreateShareState = {
  error?: string;
  createdId?: string;
};

const EXPIRY_DAYS: Record<string, number | null> = {
  "1": 1,
  "7": 7,
  "30": 30,
  never: null,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createShareAction(
  _previous: CreateShareState,
  formData: FormData,
): Promise<CreateShareState> {
  const { userId } = await auth();
  if (!userId) return { error: "Please sign in again." };

  const repoId = String(formData.get("repoId") ?? "");
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const expiry = String(formData.get("expiry") ?? "");

  if (!EMAIL.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }
  if (!(expiry in EXPIRY_DAYS)) {
    return { error: "Choose how long the share should last." };
  }

  // The repository must be one this user connected and administers.
  const repo = await getRepo(userId, repoId);
  if (!repo) return { error: "Choose one of your connected repositories." };

  const days = EXPIRY_DAYS[expiry];
  const expiresAt =
    days === null ? null : new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const id = await createShare({
    ownerUserId: userId,
    repo,
    recipientEmail: email,
    expiresAt,
  });

  revalidatePath("/app");
  return { createdId: id };
}

export async function revokeShareAction(formData: FormData) {
  const { userId } = await auth();
  if (!userId) return;

  const shareId = String(formData.get("shareId") ?? "");
  if (!shareId) return;

  // Scoped to the owner inside the query.
  await revokeShare(userId, shareId);
  revalidatePath("/app");
}
