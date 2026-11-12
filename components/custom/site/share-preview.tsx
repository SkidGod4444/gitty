import { Clock, Eye, Lock, Mail } from "lucide-react";
import Image from "next/image";

/**
 * Decorative product preview under the hero: an illustrative "share" card on
 * original artwork, with the mascot guarding it. Not interactive.
 */
export default function SharePreview() {
  return (
    <div
      aria-hidden="true"
      className="relative flex w-full items-center justify-center overflow-hidden border-y px-5 py-14 md:py-24"
    >
      <Image
        src="/assets/bg/dawn-hills.svg"
        alt=""
        fill
        unoptimized
        className="object-cover"
      />

      <div className="relative w-full max-w-md rounded-2xl border bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <span className="font-mono text-xs font-semibold tracking-wider uppercase">
            New share
          </span>
          <span className="flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground uppercase">
            <Lock className="size-3" />
            Private
          </span>
        </div>
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Repository</span>
            <span className="font-mono text-sm font-medium">
              you/your-private-repo
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Share with</span>
            <span className="flex items-center gap-2 rounded-lg border bg-stone-50 px-3 py-2 text-sm">
              <Mail className="size-4 text-muted-foreground" />
              recruiter@example.com
            </span>
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-xs font-medium uppercase">
            <span className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5">
              <Eye className="size-3.5" />
              View only
            </span>
            <span className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5">
              <Clock className="size-3.5" />
              Expires in 7 days
            </span>
          </div>
        </div>
        <div className="flex items-center justify-end border-t bg-stone-50 px-5 py-3">
          <span className="rounded-xl border border-primary bg-primary px-4 py-1.5 font-mono text-sm font-semibold text-primary-foreground uppercase">
            Create link
          </span>
        </div>
      </div>

      {/* Mascot stands at the foot of the scene on wide screens. */}
      <Image
        src="/assets/icons/mascot003.png"
        width={220}
        height={220}
        alt=""
        className="absolute bottom-0 left-[6%] hidden w-44 lg:block xl:w-56"
      />
    </div>
  );
}
