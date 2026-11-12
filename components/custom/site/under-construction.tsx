import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";

/** Placeholder for pages whose content has not been written yet. */
export default function UnderConstruction({ title }: { title: string }) {
  return (
    <section className="flex w-full flex-1 flex-col items-center justify-center gap-6 px-5 py-20 text-center">
      <Image
        src="/assets/icons/mascot002.png"
        width={180}
        height={180}
        priority
        alt=""
      />
      <span className="font-mono text-xs font-semibold tracking-wider text-blue-700 uppercase">
        Under construction
      </span>
      <h1 className="font-display text-4xl leading-tight font-light tracking-tight text-balance md:text-5xl">
        {title} <em>is being built</em>
      </h1>
      <p className="max-w-md text-pretty text-muted-foreground">
        This page is not published yet. Check back soon.
      </p>
      <Button variant="outline" asChild>
        <Link href="/">Back home</Link>
      </Button>
    </section>
  );
}
