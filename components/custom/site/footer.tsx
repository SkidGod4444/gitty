import Image from "next/image";
import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer
      id="footer"
      className="flex flex-col w-full border-t text-center mt-auto"
    >
      <section
        id="footer-bottom"
        className="flex flex-col md:flex-row items-center justify-between gap-6 p-5"
      >
        <div className="flex flex-col w-full md:max-w-sm text-center items-center md:items-start md:text-start">
          <Link
            href="/"
            className="flex items-center space-x-2 select-none cursor-pointer"
          >
            <div className="relative overflow-hidden rounded">
              <Image
                src="/assets/gitty-logo.png"
                alt=""
                className="object-center object-cover"
                width={64}
                height={60}
              />
            </div>
            <span className="font-display text-2xl font-medium italic">
              Gitty
            </span>
          </Link>
          <p className="text-sm text-muted-foreground">
            Share private repositories securely—no need to make them public. You
            control who can view your code.
          </p>
          <span className="mt-3 text-sm text-muted-foreground">
            Built with ❤️ by{" "}
            <Link
              href={
                "https://l.devwtf.in/x?utm_source=gitty&utm_medium=footer&utm_campaign=brand"
              }
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              <span className="font-medium text-primary">Saidev Dhal</span>
            </Link>
          </span>
        </div>
        <div className="flex flex-col items-center md:items-end text-center md:text-right mt-4 md:mt-0 w-full md:w-auto">
          <span className="font-display text-[54px] leading-[1.2] font-light opacity-20 md:text-[80px] md:leading-[1.4]">
            000,365
          </span>
          <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Private Repositories Shared Securely
          </p>
        </div>
      </section>
    </footer>
  );
}
