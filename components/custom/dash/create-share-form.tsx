"use client";

import { useActionState } from "react";

import {
  createShareAction,
  type CreateShareState,
} from "@/app/(dash)/app/actions";
import CopyLinkButton from "@/components/custom/dash/copy-link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Repo = { repoId: string; fullName: string };

const selectClass =
  "h-9 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export default function CreateShareForm({ repos }: { repos: Repo[] }) {
  const [state, action, pending] = useActionState<CreateShareState, FormData>(
    createShareAction,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="repoId">Repository</Label>
          <select id="repoId" name="repoId" required className={selectClass}>
            {repos.map((repo) => (
              <option key={repo.repoId} value={repo.repoId}>
                {repo.fullName}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Share with (email)</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="off"
            placeholder="name@example.com"
            required
            className="shadow-none"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="expiry">Expires</Label>
          <select
            id="expiry"
            name="expiry"
            defaultValue="7"
            className={selectClass}
          >
            <option value="1">In 1 day</option>
            <option value="7">In 7 days</option>
            <option value="30">In 30 days</option>
            <option value="never">Never</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create share"}
        </Button>
        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
        {state.createdId ? (
          <p role="status" className="flex items-center gap-2 text-sm">
            Share created. Send them the link, and tell them to sign in with
            that exact email:
            <CopyLinkButton shareId={state.createdId} />
          </p>
        ) : null}
      </div>
    </form>
  );
}
