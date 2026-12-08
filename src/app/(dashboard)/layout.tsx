import TopNav from "@/components/TopNav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen pb-16 print:pb-0 print:min-h-0">
      <TopNav />
      <main className="max-w-7xl mx-auto px-4 md:px-8 print:max-w-none print:px-0">
        {children}
      </main>
    </div>
  );
}
