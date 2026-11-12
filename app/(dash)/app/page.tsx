import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

import { revokeShareAction } from "@/app/(dash)/app/actions";
import CopyLinkButton from "@/components/custom/dash/copy-link-button";
import CreateShareForm from "@/components/custom/dash/create-share-form";
import { Button } from "@/components/ui/button";
import { getGithubConfig, installUrl } from "@/lib/server/github";
import {
  listRepos,
  listShares,
  type ShareWithViews,
} from "@/lib/server/shares";

export const metadata: Metadata = {
  title: "Dashboard",
};

const NOTICES: Record<string, { tone: "ok" | "warn"; text: string }> = {
  connected: {
    tone: "ok",
    text: "GitHub connected. Your repositories are up to date.",
  },
  "no-repos": {
    tone: "warn",
    text: "GitHub is connected, but the app has no repositories you administer. Add some on GitHub, then refresh.",
  },
  failed: {
    tone: "warn",
    text: "Connecting to GitHub did not complete. Please try again.",
  },
  "not-configured": {
    tone: "warn",
    text: "The GitHub App is not configured on this server yet.",
  },
};

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function shareStatus(share: ShareWithViews) {
  if (share.revoked_at) return { label: "Revoked", active: false };
  if (share.expires_at && share.expires_at.getTime() <= Date.now()) {
    return { label: "Expired", active: false };
  }
  return { label: "Active", active: true };
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-xs font-semibold tracking-wider text-blue-700 uppercase">
      {children}
    </span>
  );
}

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ github?: string }>;
}) {
  // Redirects signed-out visitors to /auth.
  const { userId } = await auth.protect();

  const { github } = await searchParams;
  const notice = github ? NOTICES[github] : undefined;

  const config = getGithubConfig();
  const [repos, shares] = await Promise.all([
    listRepos(userId),
    listShares(userId),
  ]);

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-2 border-b px-6 py-10">
        <Eyebrow>Dashboard</Eyebrow>
        <h1 className="font-display text-4xl font-light tracking-tight">
          Your <em>shares</em>
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Connect GitHub, pick a private repository, and choose who can read it.
          They sign in to Gitty to view it; the repository stays private.
        </p>
      </header>

      {notice ? (
        <p
          role="status"
          className={`border-b px-6 py-3 text-sm ${
            notice.tone === "ok"
              ? "bg-emerald-50 text-emerald-900"
              : "bg-amber-50 text-amber-900"
          }`}
        >
          {notice.text}
        </p>
      ) : null}

      {/* Step 1: GitHub */}
      <section className="flex flex-col gap-4 border-b bg-white px-6 py-8">
        <Eyebrow>#01 - Connect GitHub</Eyebrow>
        {!config ? (
          <p className="max-w-2xl text-muted-foreground">
            The GitHub App is not configured on this server yet. Add the
            <code className="mx-1 font-mono text-sm">GITHUB_APP_*</code>
            values to the environment and restart.
          </p>
        ) : repos.length === 0 ? (
          <>
            <p className="max-w-2xl text-muted-foreground">
              Install the Gitty app on the repositories you want to share. It
              gets read-only access to code, and only to the repositories you
              pick.
            </p>
            <div>
              <Button asChild>
                <a href="/api/github/connect">Connect GitHub</a>
              </Button>
            </div>
          </>
        ) : (
          <>
            <ul className="flex flex-wrap gap-2">
              {repos.map((repo) => (
                <li
                  key={repo.repo_id}
                  className="rounded-lg border px-3 py-1.5 font-mono text-sm"
                >
                  {repo.full_name}
                  <span className="ml-2 text-xs text-muted-foreground uppercase">
                    {repo.is_private ? "Private" : "Public"}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" asChild>
                <a href="/api/github/connect">Refresh</a>
              </Button>
              <Button variant="outline" asChild>
                <a href={installUrl(config)}>Add or remove repositories</a>
              </Button>
            </div>
          </>
        )}
      </section>

      {/* Step 2: create */}
      <section className="flex flex-col gap-4 border-b px-6 py-8">
        <Eyebrow>#02 - New share</Eyebrow>
        {repos.length === 0 ? (
          <p className="text-muted-foreground">
            Connect GitHub first to choose a repository.
          </p>
        ) : (
          <CreateShareForm
            repos={repos.map((repo) => ({
              repoId: repo.repo_id,
              fullName: repo.full_name,
            }))}
          />
        )}
      </section>

      {/* Step 3: manage */}
      <section className="flex flex-1 flex-col gap-4 bg-white px-6 py-8">
        <Eyebrow>#03 - Shares</Eyebrow>
        {shares.length === 0 ? (
          <p className="text-muted-foreground">No shares yet.</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border">
            {shares.map((share) => {
              const status = shareStatus(share);
              return (
                <li
                  key={share.id}
                  className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate font-mono text-sm font-medium">
                      {share.repo_full_name}
                      <span className="ml-2 text-muted-foreground">
                        @{share.ref}
                      </span>
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      {share.recipient_email}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground uppercase">
                      <span
                        className={
                          status.active ? "text-emerald-700" : "text-red-700"
                        }
                      >
                        {status.label}
                      </span>
                      {" · "}
                      {share.expires_at
                        ? `Expires ${dateFormat.format(share.expires_at)}`
                        : "No expiry"}
                      {" · "}
                      {share.view_count === 0 || !share.last_viewed_at
                        ? "Not viewed"
                        : `${share.view_count} view${share.view_count === 1 ? "" : "s"}, last ${dateFormat.format(share.last_viewed_at)}`}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button variant="outline" asChild>
                      <Link href={`/s/${share.id}`}>Open</Link>
                    </Button>
                    {status.active ? (
                      <>
                        <CopyLinkButton shareId={share.id} />
                        <form action={revokeShareAction}>
                          <input
                            type="hidden"
                            name="shareId"
                            value={share.id}
                          />
                          <Button type="submit" variant="destructive">
                            Revoke
                          </Button>
                        </form>
                      </>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
