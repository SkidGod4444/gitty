import PageShell from "@/components/custom/site/page-shell";

export default function LegalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <PageShell>{children}</PageShell>;
}
