import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.backendToken) redirect("/login");

  return (
    // The color-scheme property is set here (not on <html>) so auth pages
    // keep their own form-control rendering unaffected.
    // The [color-scheme:dark] / [color-scheme:light] classes are applied by the
    // JS theme system via the .dark class on <html>.  We set a fallback
    // color-scheme:dark inline because the default theme is dark.
    <div
      className="flex min-h-screen bg-bg dark:[color-scheme:dark] [color-scheme:light]"
      style={{ colorScheme: "inherit" }}
    >
      {/* Sidebar is intentionally dark in both modes — no changes there */}
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar />
        <main className="flex-1 p-5 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
