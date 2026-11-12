import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { Check } from "lucide-react";
import Image from "next/image";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Get started",
};

const points = [
  "No need to make your repositories public",
  "You control who can view your code",
  "Viewers just sign in. No GitHub account needed",
];

// One page for both: `withSignUp` lets new visitors create an account from
// the same form that existing users sign in with.
export default function AuthPage() {
  return (
    <div className="grid w-full flex-1 lg:grid-cols-2">
      {/* Left: artwork and the pitch (wide screens only) */}
      <aside className="relative hidden flex-col justify-end overflow-hidden border-r p-10 lg:flex xl:p-14">
        <Image
          src="/assets/bg/dawn-hills.svg"
          alt=""
          fill
          priority
          unoptimized
          className="object-cover"
        />
        <div className="relative flex max-w-md flex-col gap-6 text-white">
          <p className="font-display text-4xl leading-[1.1] font-light tracking-tight text-balance xl:text-5xl">
            Private code, shared on <em>your</em> terms.
          </p>
          <ul className="flex flex-col gap-3">
            {points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 font-mono text-xs font-medium tracking-wide uppercase"
              >
                <Check
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Right: the form */}
      <div className="flex flex-col items-center justify-center px-5 py-12">
        <div className="flex w-full max-w-sm flex-col items-center gap-6">
          <div className="flex items-center gap-2 select-none">
            <Image
              src="/assets/gitty-logo.png"
              width={64}
              height={60}
              priority
              alt=""
            />
            <span className="font-display text-3xl font-medium italic">
              Gitty
            </span>
          </div>
          <Suspense>
            <SignIn
              withSignUp
              appearance={{
                variables: {
                  borderRadius: "0.75rem",
                  fontFamily: "var(--font-geist)",
                  fontFamilyButtons: "var(--font-geist-mono)",
                },
                elements: {
                  rootBox: "w-full",
                  cardBox: "w-full max-w-none rounded-2xl border shadow-none",
                  card: "shadow-none",
                  headerTitle:
                    "font-display text-2xl font-light tracking-tight",
                  socialButtonsBlockButton: "h-10 rounded-xl",
                  socialButtonsBlockButtonText:
                    "font-mono text-xs font-semibold uppercase",
                  dividerText: "font-mono text-xs uppercase",
                  formFieldInput: "h-10 rounded-xl",
                  formButtonPrimary:
                    "h-10 rounded-xl font-mono text-sm font-semibold uppercase shadow-none",
                },
              }}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
