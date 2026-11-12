import SiteFooter from "@/components/custom/site/footer";

/** Bordered, centred column with the site footer. Shared by public and legal pages. */
export default function PageShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col border-x">
      {children}
      <SiteFooter />
    </div>
  );
}
