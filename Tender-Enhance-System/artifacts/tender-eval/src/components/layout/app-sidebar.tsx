import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  Users,
  CheckSquare,
  History,
  BarChart3,
  Settings,
  Menu,
  Shield,
  ChevronDown,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Tenders", href: "/tenders", icon: FileText },
  { name: "Bidders", href: "/bidders", icon: Users },
  { name: "Review Queue", href: "/review", icon: CheckSquare },
  { name: "Audit Logs", href: "/audit-logs", icon: History },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Admin", href: "/admin", icon: Settings },
];

export function AppSidebar() {
  const [location] = useLocation();
  const [adminOpen, setAdminOpen] = useState(false);

  const NavLinks = () => (
    <div className="flex flex-col gap-0.5 py-2">
      <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
        Navigation
      </p>
      {navItems.map((item) => {
        const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
        const isAdmin = item.name === "Admin";
        return (
          <div key={item.name}>
            {isAdmin ? (
              <div>
                <button
                  onClick={() => setAdminOpen(!adminOpen)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all cursor-pointer",
                    isActive ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <item.icon className="h-4 w-4" />
                    {item.name}
                  </span>
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", adminOpen && "rotate-180")} />
                </button>
                {adminOpen && (
                  <div className="ml-4 mt-0.5 flex flex-col gap-0.5">
                    <Link href="/admin/users">
                      <span className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all cursor-pointer",
                        location === "/admin/users" ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      )}>
                        <Users className="h-3.5 w-3.5" /> Users
                      </span>
                    </Link>
                    <Link href="/admin/reports">
                      <span className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all cursor-pointer",
                        location === "/admin/reports" ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      )}>
                        <BarChart3 className="h-3.5 w-3.5" /> Reports
                      </span>
                    </Link>
                    <Link href="/admin/audit-logs">
                      <span className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all cursor-pointer",
                        location === "/admin/audit-logs" ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      )}>
                        <History className="h-3.5 w-3.5" /> Audit Logs
                      </span>
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <Link key={item.name} href={item.href}>
                <span
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all hover:text-white cursor-pointer",
                    isActive ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </span>
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <div className="hidden border-r bg-sidebar md:block md:w-60 lg:w-64 fixed inset-y-0 z-50">
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-2 px-5 py-4">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-sidebar-foreground leading-tight">K-TenderEval</span>
              <span className="text-[10px] text-sidebar-foreground/50 leading-tight">GOVT. OF KARNATAKA</span>
            </div>
          </div>
          <div className="flex-1 overflow-auto py-2 px-3">
            <NavLinks />
          </div>
          <div className="border-t border-sidebar-border/50 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-sidebar-foreground truncate">hamnarahm65@g...</span>
                <span className="text-[10px] text-sidebar-foreground/50">Procurement Officer</span>
              </div>
              <ChevronDown className="h-3 w-3 text-sidebar-foreground/40 ml-auto flex-shrink-0" />
            </div>
          </div>
        </div>
      </div>
      <div className="md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[260px] p-0 bg-sidebar border-r-0">
            <div className="flex items-center gap-2 px-5 py-4">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                <Shield className="h-4 w-4 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-sidebar-foreground leading-tight">K-TenderEval</span>
                <span className="text-[10px] text-sidebar-foreground/50">GOVT. OF KARNATAKA</span>
              </div>
            </div>
            <div className="px-3">
              <NavLinks />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
