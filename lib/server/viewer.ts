import "server-only";

import { currentUser } from "@clerk/nextjs/server";

import type { Viewer } from "@/lib/server/shares";

/** The signed-in person and the email addresses Clerk has verified for them. */
export async function getViewer(): Promise<Viewer | null> {
  const user = await currentUser();
  if (!user) return null;
  return {
    userId: user.id,
    verifiedEmails: user.emailAddresses
      .filter((email) => email.verification?.status === "verified")
      .map((email) => email.emailAddress.toLowerCase()),
  };
}
