import "server-only";

import { randomBytes } from "node:crypto";

import { getDb } from "@/lib/server/db";
import type { AdminRepo } from "@/lib/server/github";

/**
 * Data access for repositories, shares and the view log.
 * Every function that touches owner data takes the owner's user id and
 * filters by it; callers get that id from `auth()`, never from the request.
 */

export type RepoRow = {
  repo_id: string;
  installation_id: string;
  full_name: string;
  default_branch: string;
  is_private: boolean;
};

export type ShareRow = {
  id: string;
  owner_user_id: string;
  installation_id: string;
  repo_id: string;
  repo_full_name: string;
  ref: string;
  recipient_email: string;
  expires_at: Date | null;
  revoked_at: Date | null;
  created_at: Date;
};

export type ShareWithViews = ShareRow & {
  view_count: number;
  last_viewed_at: Date | null;
};

export async function replaceRepos(ownerUserId: string, repos: AdminRepo[]) {
  const db = await getDb();
  await db.query("DELETE FROM github_repos WHERE owner_user_id = $1", [
    ownerUserId,
  ]);
  for (const repo of repos) {
    await db.query(
      `INSERT INTO github_repos
         (owner_user_id, repo_id, installation_id, full_name, default_branch, is_private)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (owner_user_id, repo_id) DO NOTHING`,
      [
        ownerUserId,
        repo.repoId,
        repo.installationId,
        repo.fullName,
        repo.defaultBranch,
        repo.isPrivate,
      ],
    );
  }
}

export async function listRepos(ownerUserId: string): Promise<RepoRow[]> {
  const db = await getDb();
  return db.query<RepoRow>(
    `SELECT repo_id, installation_id, full_name, default_branch, is_private
       FROM github_repos WHERE owner_user_id = $1 ORDER BY full_name`,
    [ownerUserId],
  );
}

export async function getRepo(
  ownerUserId: string,
  repoId: string,
): Promise<RepoRow | null> {
  const db = await getDb();
  const rows = await db.query<RepoRow>(
    `SELECT repo_id, installation_id, full_name, default_branch, is_private
       FROM github_repos WHERE owner_user_id = $1 AND repo_id = $2`,
    [ownerUserId, repoId],
  );
  return rows[0] ?? null;
}

export async function createShare(input: {
  ownerUserId: string;
  repo: RepoRow;
  recipientEmail: string;
  expiresAt: Date | null;
}): Promise<string> {
  const db = await getDb();
  // The id is an address, not a credential: access also requires signing in
  // with the recipient's verified email.
  const id = randomBytes(12).toString("base64url");
  await db.query(
    `INSERT INTO shares
       (id, owner_user_id, installation_id, repo_id, repo_full_name, ref, recipient_email, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      id,
      input.ownerUserId,
      input.repo.installation_id,
      input.repo.repo_id,
      input.repo.full_name,
      input.repo.default_branch,
      input.recipientEmail.trim().toLowerCase(),
      input.expiresAt,
    ],
  );
  return id;
}

export async function listShares(
  ownerUserId: string,
): Promise<ShareWithViews[]> {
  const db = await getDb();
  const rows = await db.query<
    ShareRow & { view_count: string | number; last_viewed_at: Date | null }
  >(
    `SELECT s.*,
            (SELECT count(*) FROM share_views v WHERE v.share_id = s.id) AS view_count,
            (SELECT max(viewed_at) FROM share_views v WHERE v.share_id = s.id) AS last_viewed_at
       FROM shares s
      WHERE s.owner_user_id = $1
      ORDER BY s.created_at DESC`,
    [ownerUserId],
  );
  return rows.map((row) => ({ ...row, view_count: Number(row.view_count) }));
}

export async function revokeShare(ownerUserId: string, shareId: string) {
  const db = await getDb();
  await db.query(
    `UPDATE shares SET revoked_at = now()
      WHERE id = $1 AND owner_user_id = $2 AND revoked_at IS NULL`,
    [shareId, ownerUserId],
  );
}

export async function getShare(shareId: string): Promise<ShareRow | null> {
  const db = await getDb();
  const rows = await db.query<ShareRow>("SELECT * FROM shares WHERE id = $1", [
    shareId,
  ]);
  return rows[0] ?? null;
}

export type Viewer = { userId: string; verifiedEmails: string[] };

/**
 * The single access decision for a share. Returns the share only when the
 * viewer may read it; every refusal looks the same to the caller so a
 * stranger learns nothing about who a share was meant for.
 */
export function canView(
  share: ShareRow | null,
  viewer: Viewer,
): share is ShareRow {
  if (!share) return false;
  if (share.revoked_at) return false;
  if (share.expires_at && share.expires_at.getTime() <= Date.now())
    return false;
  if (share.owner_user_id === viewer.userId) return true;
  return viewer.verifiedEmails
    .map((email) => email.trim().toLowerCase())
    .includes(share.recipient_email);
}

export async function recordView(input: {
  shareId: string;
  viewer: Viewer;
  path: string;
}) {
  const db = await getDb();
  await db.query(
    `INSERT INTO share_views (share_id, viewer_user_id, viewer_email, path)
     VALUES ($1, $2, $3, $4)`,
    [
      input.shareId,
      input.viewer.userId,
      input.viewer.verifiedEmails[0] ?? "",
      input.path,
    ],
  );
}
