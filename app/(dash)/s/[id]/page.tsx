import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { File, Folder } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  getFileText,
  getRepoTree,
  type RepoTarget,
  type TreeEntry,
} from "@/lib/server/github";
import { canView, getShare, recordView } from "@/lib/server/shares";
import { getViewer } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "Shared repository",
  robots: { index: false, follow: false },
};

const MAX_FILE_BYTES = 400_000;
const MAX_TREE_ENTRIES = 3000;

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** One message for every refusal, so nothing about the share leaks. */
function NoAccess() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-20 text-center">
      <span className="font-mono text-xs font-semibold tracking-wider text-blue-700 uppercase">
        No access
      </span>
      <h1 className="font-display text-4xl font-light tracking-tight text-balance">
        This share is <em>not available</em>
      </h1>
      <p className="max-w-md text-pretty text-muted-foreground">
        It may have expired or been revoked, or it was shared with a different
        email address than the one you signed in with.
      </p>
      <Button variant="outline" asChild>
        <Link href="/">Back home</Link>
      </Button>
    </section>
  );
}

export default async function SharePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ path?: string }>;
}) {
  const { id } = await params;
  const { path: requestedPath } = await searchParams;

  // Sign-in is required; afterwards the visitor comes back to this share.
  const { userId, redirectToSignIn } = await auth();
  if (!userId) {
    return redirectToSignIn({ returnBackUrl: `/s/${encodeURIComponent(id)}` });
  }

  const viewer = await getViewer();
  const share = await getShare(id);
  if (!viewer || !canView(share, viewer)) return <NoAccess />;

  // Repository and branch come from the share row, never from the URL.
  const target: RepoTarget = {
    installationId: share.installation_id,
    repoId: share.repo_id,
    fullName: share.repo_full_name,
    ref: share.ref,
  };

  let entries: TreeEntry[];
  let truncated: boolean;
  try {
    ({ entries, truncated } = await getRepoTree(target));
  } catch (error) {
    // Uninstalled app, removed repository, or GitHub refusing: deny.
    console.error("[share] tree fetch failed", error);
    return <NoAccess />;
  }

  // A path is only honoured if it names a file that exists in the tree.
  const selected = requestedPath
    ? entries.find(
        (entry) => entry.type === "blob" && entry.path === requestedPath,
      )
    : undefined;

  let fileText: string | null = null;
  let fileNote: string | null = null;
  if (selected) {
    if (selected.size > MAX_FILE_BYTES) {
      fileNote = "This file is too large to display.";
    } else {
      try {
        const text = await getFileText(target, selected.path);
        if (text.includes("\u0000")) {
          fileNote = "This looks like a binary file and cannot be displayed.";
        } else {
          fileText = text;
        }
      } catch (error) {
        console.error("[share] file fetch failed", error);
        fileNote = "This file could not be loaded.";
      }
    }
  }

  await recordView({ shareId: share.id, viewer, path: selected?.path ?? "" });

  const visible = entries.slice(0, MAX_TREE_ENTRIES);
  const lines = fileText === null ? [] : fileText.split("\n");

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-1 border-b px-6 py-6">
        <span className="font-mono text-xs font-semibold tracking-wider text-blue-700 uppercase">
          Shared with you · read-only
        </span>
        <h1 className="font-mono text-xl font-medium break-all">
          {share.repo_full_name}
          <span className="ml-2 text-muted-foreground">@{share.ref}</span>
        </h1>
        {share.expires_at ? (
          <p className="text-sm text-muted-foreground">
            Access ends {dateFormat.format(share.expires_at)}.
          </p>
        ) : null}
      </header>

      <div className="grid flex-1 md:grid-cols-[18rem_1fr]">
        <nav
          aria-label="Files"
          className="max-h-[70vh] overflow-auto border-b bg-white p-3 md:max-h-none md:border-r md:border-b-0"
        >
          <ul className="flex flex-col font-mono text-sm">
            {visible.map((entry) => {
              const depth = entry.path.split("/").length - 1;
              const name = entry.path.split("/").pop();
              const style = { paddingLeft: `${depth * 14 + 8}px` };
              if (entry.type === "tree") {
                return (
                  <li
                    key={entry.path}
                    style={style}
                    className="flex items-center gap-2 py-1 text-muted-foreground"
                  >
                    <Folder className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{name}</span>
                  </li>
                );
              }
              const active = entry.path === selected?.path;
              return (
                <li key={entry.path}>
                  <Link
                    href={`/s/${share.id}?path=${encodeURIComponent(entry.path)}`}
                    style={style}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-md py-1 pr-2 hover:bg-accent ${
                      active ? "bg-accent font-medium" : ""
                    }`}
                  >
                    <File className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {truncated || entries.length > MAX_TREE_ENTRIES ? (
            <p className="mt-3 px-2 text-xs text-muted-foreground">
              This repository is large; only part of the file list is shown.
            </p>
          ) : null}
        </nav>

        <section className="min-w-0">
          {!selected ? (
            <p className="p-6 text-muted-foreground">
              Choose a file to read it.
            </p>
          ) : (
            <>
              <div className="border-b px-4 py-2 font-mono text-sm break-all">
                {selected.path}
              </div>
              {fileNote ? (
                <p className="p-6 text-muted-foreground">{fileNote}</p>
              ) : (
                // Rendered as plain text only: never as HTML or Markdown.
                <pre className="overflow-auto p-4 font-mono text-[13px] leading-5">
                  {lines.map((line, index) => (
                    <div key={index} className="flex">
                      <span className="mr-4 w-10 shrink-0 text-right text-muted-foreground select-none">
                        {index + 1}
                      </span>
                      <span className="whitespace-pre">{line}</span>
                    </div>
                  ))}
                </pre>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
