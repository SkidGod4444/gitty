import SiteNavbar from "@/components/custom/site/navbar";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNavbar />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col border-x">
        {children}
      </main>
    </div>
  );
}
