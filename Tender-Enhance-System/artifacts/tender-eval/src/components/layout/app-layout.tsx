import { AppSidebar } from "./app-sidebar";
import { useLocation } from "wouter";
import { Bell } from "lucide-react";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/tenders": "Tenders",
  "/tenders/new": "Create Tender",
  "/bidders": "Bidders",
  "/review": "Review Queue",
  "/audit-logs": "Audit Logs",
  "/analytics": "Analytics",
  "/admin": "Admin Portal",
  "/admin/users": "User Management",
  "/admin/reports": "Evaluation Reports",
  "/admin/audit-logs": "Audit Trail",
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const isAuthPage = location === "/" || location === "/signin" || location === "/signup";
  if (isAuthPage) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const pageTitle = pageTitles[location] || "";

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar />
      <div className="flex flex-col flex-1 md:ml-60 lg:ml-64">
        <header className="flex items-center justify-between px-6 py-3 border-b bg-white">
          <span className="text-sm font-medium text-muted-foreground">{pageTitle}</span>
          <button className="relative p-2 rounded-lg hover:bg-accent transition-colors">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />
          </button>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
