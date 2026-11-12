// Layout and type system studied from https://autosend.com (design only;
// copy, mascots and marks are Gitty's own).
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import SharePreview from "@/components/custom/site/share-preview";
import { Button } from "@/components/ui/button";

const features = [
  {
    eyebrow: "Private by default",
    lead: "Keep it private.",
    title: "Share it anyway.",
    body: "Give access to your private repositories without making them public. Your code stays private while the right people get to see it.",
    cta: { label: "Get started", href: "/auth" },
  },
  {
    eyebrow: "You are in control",
    lead: "You decide",
    title: "who views your code.",
    body: "Share securely with collaborators, recruiters, or friends, and never compromise on privacy.",
    cta: { label: "See pricing", href: "/pricing" },
  },
];

export default function Home() {
  return (
    <div className="flex w-full flex-col items-center">
      <section
        id="hero"
        className="flex w-full flex-col items-center justify-center gap-8 px-5 pt-20 pb-16 md:pt-28 md:pb-20"
      >
        <h1 className="max-w-3xl text-center font-display text-5xl leading-[1.1] font-light tracking-tight text-balance sm:text-6xl md:text-7xl">
          Share <em>private</em> repos, securely &amp; <em>effortlessly</em>
        </h1>
        <p className="max-w-xl text-center text-lg leading-relaxed text-pretty text-muted-foreground md:text-xl">
          Give access to your private repositories—no need to make them public.
          With Gitty, you control who can view your code. Share securely with
          collaborators, recruiters, or friends and never compromise on privacy.
        </p>
        <div className="flex flex-row flex-wrap items-center justify-center gap-4">
          <Button variant="outline" asChild>
            <Link href="/pricing">Custom Pricing</Link>
          </Button>
          <Button asChild>
            <Link href="/auth">Get Started</Link>
          </Button>
        </div>
      </section>
      <SharePreview />
      <section
        id="features"
        aria-label="Features"
        className="flex w-full flex-col md:flex-row"
      >
        {features.map((feature, index) => (
          <article
            key={feature.eyebrow}
            className="flex flex-1 flex-col border-b bg-white last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0"
          >
            <div className="flex flex-1 flex-col gap-4 p-6">
              <span className="font-mono text-xs font-semibold tracking-wider text-blue-700 uppercase">
                #{String(index + 1).padStart(2, "0")} - {feature.eyebrow}
              </span>
              <h2 className="text-3xl leading-tight tracking-tight text-balance">
                {feature.lead}{" "}
                <span className="text-muted-foreground">{feature.title}</span>
              </h2>
              <p className="text-pretty text-muted-foreground">
                {feature.body}
              </p>
            </div>
            <Link
              href={feature.cta.href}
              className="flex items-center justify-between border-t bg-stone-50 px-6 py-3 font-mono text-xs font-medium uppercase transition-colors hover:bg-accent"
            >
              {feature.cta.label}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </article>
        ))}
      </section>
      <section
        id="cta"
        className="flex w-full flex-col items-center justify-center gap-6 border-t px-6 py-10 md:flex-row"
      >
        <Image
          src="/assets/icons/mascot001.png"
          width={120}
          height={120}
          alt=""
        />
        <div className="flex flex-1 flex-col items-center md:items-start">
          <h2 className="text-center font-display text-3xl font-light tracking-tight md:text-start">
            Ready to share your code? Start free today.
          </h2>
          <p className="mt-2 text-center text-pretty text-muted-foreground md:text-start">
            Join thousands of developers who trust Gitty to showcase their work
            safely. No credit card required—get started in seconds and
            experience the future of code collaboration.
          </p>
        </div>
        <Button asChild>
          <Link href="/auth">Get Started</Link>
        </Button>
      </section>
    </div>
  );
}
