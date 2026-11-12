import { timingSafeEqual } from "node:crypto";

import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import {
  exchangeCodeForUserToken,
  getGithubConfig,
  installUrl,
  listAdminRepos,
} from "@/lib/server/github";
import { replaceRepos } from "@/lib/server/shares";

const STATE_COOKIE = "gitty_gh_state";

function sameState(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** GitHub sends the user back here with a one-time `code`. */
export async function GET(request: NextRequest) {
  const back = (status: string) =>
    NextResponse.redirect(new URL(`/app?github=${status}`, request.url));

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  const config = getGithubConfig();
  if (!config) return back("not-configured");

  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  jar.delete({ name: STATE_COOKIE, path: "/api/github" });

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!code || !state || !expected || !sameState(state, expected)) {
    return back("failed");
  }

  try {
    // The user token lives only for this request and is never stored.
    const userToken = await exchangeCodeForUserToken(code);
    const { installationCount, repos } = await listAdminRepos(userToken);

    if (installationCount === 0) {
      // Signed in to GitHub but the app is not installed anywhere yet.
      return NextResponse.redirect(installUrl(config));
    }

    await replaceRepos(userId, repos);
    return back(repos.length > 0 ? "connected" : "no-repos");
  } catch (error) {
    console.error("[github callback]", error);
    return back("failed");
  }
}
