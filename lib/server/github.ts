import "server-only";

import { createSign } from "node:crypto";

/**
 * GitHub App client. Server-only: nothing here may reach the browser.
 *
 * Two kinds of token are used:
 * - a short-lived *user* token, only during "Connect GitHub", to learn which
 *   installations and repositories the signed-in person administers. It is
 *   never stored.
 * - an *installation* token, minted per repository with read-only contents
 *   access, to fetch files for a share.
 */

const API = "https://api.github.com";
const API_VERSION = "2022-11-28";

export type GithubConfig = {
  slug: string;
  clientId: string;
  clientSecret: string;
  privateKey: string;
};

export function getGithubConfig(): GithubConfig | null {
  const slug = process.env.GITHUB_APP_SLUG;
  const clientId = process.env.GITHUB_APP_CLIENT_ID;
  const clientSecret = process.env.GITHUB_APP_CLIENT_SECRET;
  const keyBase64 = process.env.GITHUB_APP_PRIVATE_KEY_BASE64;
  if (!slug || !clientId || !clientSecret || !keyBase64) return null;
  return {
    slug,
    clientId,
    clientSecret,
    privateKey: Buffer.from(keyBase64, "base64").toString("utf8"),
  };
}

function requireConfig(): GithubConfig {
  const config = getGithubConfig();
  if (!config) throw new GithubError(500, "GitHub App is not configured.");
  return config;
}

export class GithubError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "GithubError";
  }
}

export function installUrl(config: GithubConfig) {
  return `https://github.com/apps/${encodeURIComponent(config.slug)}/installations/new`;
}

export function authorizeUrl(
  config: GithubConfig,
  state: string,
  redirectUri: string,
) {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  return url.toString();
}

async function gh<T>(
  path: string,
  token: string,
  init: RequestInit & { accept?: string } = {},
): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: init.accept ?? "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": API_VERSION,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!response.ok) {
    throw new GithubError(
      response.status,
      `GitHub request failed (${response.status}).`,
    );
  }
  if (init.accept?.includes("raw")) return (await response.text()) as T;
  return (await response.json()) as T;
}

// ---------------------------------------------------------------- user side

/** Exchange the OAuth `code` from the callback for a short-lived user token. */
export async function exchangeCodeForUserToken(code: string): Promise<string> {
  const config = requireConfig();
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    cache: "no-store",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
    }),
  });
  const data = (await response.json()) as { access_token?: string };
  if (!response.ok || !data.access_token) {
    throw new GithubError(401, "GitHub did not return a user token.");
  }
  return data.access_token;
}

export type AdminRepo = {
  repoId: string;
  installationId: string;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
};

/**
 * Repositories the user both installed the app on and administers.
 * Asking GitHub with the user's own token is what proves control; an
 * `installation_id` from a redirect URL can be forged.
 */
export async function listAdminRepos(userToken: string): Promise<{
  installationCount: number;
  repos: AdminRepo[];
}> {
  const config = requireConfig();
  const { installations } = await gh<{
    installations: { id: number; app_slug?: string }[];
  }>("/user/installations?per_page=100", userToken);

  const mine = installations.filter(
    (installation) =>
      !installation.app_slug || installation.app_slug === config.slug,
  );

  const repos: AdminRepo[] = [];
  for (const installation of mine) {
    for (let page = 1; page <= 5; page++) {
      const data = await gh<{
        repositories: {
          id: number;
          full_name: string;
          private: boolean;
          default_branch: string;
          permissions?: { admin?: boolean };
        }[];
      }>(
        `/user/installations/${installation.id}/repositories?per_page=100&page=${page}`,
        userToken,
      );
      for (const repo of data.repositories) {
        if (!repo.permissions?.admin) continue;
        repos.push({
          repoId: String(repo.id),
          installationId: String(installation.id),
          fullName: repo.full_name,
          defaultBranch: repo.default_branch,
          isPrivate: repo.private,
        });
      }
      if (data.repositories.length < 100) break;
    }
  }
  return { installationCount: mine.length, repos };
}

// ----------------------------------------------------------------- app side

export function appJwt(config: GithubConfig): string {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iat: now - 60,
    exp: now + 9 * 60,
    iss: config.clientId,
  })}`;
  const signature = createSign("RSA-SHA256")
    .update(unsigned)
    .sign(config.privateKey, "base64url");
  return `${unsigned}.${signature}`;
}

const tokenCache = new Map<string, { token: string; expiresAt: number }>();

/** Installation token limited to one repository, contents read-only. */
async function repoToken(
  installationId: string,
  repoId: string,
): Promise<string> {
  const key = `${installationId}:${repoId}`;
  const cached = tokenCache.get(key);
  if (cached && cached.expiresAt > Date.now() + 5 * 60_000) return cached.token;

  const config = requireConfig();
  const data = await gh<{ token: string; expires_at: string }>(
    `/app/installations/${encodeURIComponent(installationId)}/access_tokens`,
    appJwt(config),
    {
      method: "POST",
      body: JSON.stringify({
        repository_ids: [Number(repoId)],
        permissions: { contents: "read" },
      }),
    },
  );
  tokenCache.set(key, {
    token: data.token,
    expiresAt: new Date(data.expires_at).getTime(),
  });
  return data.token;
}

export type RepoTarget = {
  installationId: string;
  repoId: string;
  fullName: string;
  ref: string;
};

export type TreeEntry = { path: string; type: "blob" | "tree"; size: number };

function repoPath(fullName: string) {
  return fullName.split("/").map(encodeURIComponent).join("/");
}

export async function getRepoTree(
  target: RepoTarget,
): Promise<{ entries: TreeEntry[]; truncated: boolean }> {
  const token = await repoToken(target.installationId, target.repoId);
  const data = await gh<{
    tree: { path: string; type: string; size?: number }[];
    truncated: boolean;
  }>(
    `/repos/${repoPath(target.fullName)}/git/trees/${encodeURIComponent(target.ref)}?recursive=1`,
    token,
  );
  const entries = data.tree
    .filter((entry) => entry.type === "blob" || entry.type === "tree")
    .map((entry) => ({
      path: entry.path,
      type: entry.type as "blob" | "tree",
      size: entry.size ?? 0,
    }));
  return { entries, truncated: data.truncated };
}

/**
 * Raw text of one file. Callers must pass a path taken from `getRepoTree`,
 * never one built from user input.
 */
export async function getFileText(
  target: RepoTarget,
  path: string,
): Promise<string> {
  const token = await repoToken(target.installationId, target.repoId);
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return gh<string>(
    `/repos/${repoPath(target.fullName)}/contents/${encodedPath}?ref=${encodeURIComponent(target.ref)}`,
    token,
    { accept: "application/vnd.github.raw+json" },
  );
}
