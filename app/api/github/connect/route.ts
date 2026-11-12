import { randomBytes } from "node:crypto";

import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { authorizeUrl, getGithubConfig } from "@/lib/server/github";

const STATE_COOKIE = "gitty_gh_state";

/**
 * Starts "Connect GitHub", and is also the GitHub App's Setup URL, so GitHub
 * sends people back here after installing or changing the app. Any
 * `installation_id` on the URL is ignored: the callback asks GitHub directly.
 */
export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  const config = getGithubConfig();
  if (!config) {
    return NextResponse.redirect(
      new URL("/app?github=not-configured", request.url),
    );
  }

  const state = randomBytes(24).toString("base64url");
  (await cookies()).set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/github",
    maxAge: 600,
  });

  const redirectUri = new URL("/api/github/callback", request.url).toString();
  return NextResponse.redirect(authorizeUrl(config, state, redirectUri));
}
