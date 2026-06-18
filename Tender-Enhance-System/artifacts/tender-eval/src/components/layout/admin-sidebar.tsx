import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  FileText,
  ClipboardCheck,
  BarChart3,
  ScanLine,
  Shield,
  Settings,
  LogOut,
  ChevronRight,
  ShieldAlert,
  Activity,
  Menu,
  X,
  Crown,
} from "lucide-react";
import { useAdminAuth } from "@/context/admin-auth";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/admin/dashboard" },
  { icon: Users, label: "User Management", href: "/admin/users" },
  { icon: FileText, label: "Tender Management", href: "/admin/tenders" },
  { icon: ClipboardCheck, label: "Evaluation Monitoring", href: "/admin/evaluations" },
  { icon: BarChart3, label: "Reports", href: "/admin/reports" },
  { icon: Activity, label: "Analytics", href: "/admin/analytics" },
  { icon: ScanLine, label: "OCR Monitoring", href: "/admin/ocr" },
  { icon: Shield, label: "Audit Logs", href: "/admin/audit-logs" },
  { icon: Settings, label: "System Settings", href: "/admin/settings" },
  { icon: ShieldAlert, label: "Role Management", href: "/admin/roles" },
];

export function AdminSidebar() {
  const [location] = useLocation();
  const { user, logout } = useAdminAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-[#1a2c38] text-white md:hidden"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-screen bg-[#111827] text-white flex flex-col transition-all duration-300 z-40
          ${collapsed ? "w-16" : "w-64"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* Branding */}
        <div className={`flex items-center gap-3 px-5 py-5 border-b border-white/10 ${collapsed ? "justify-center px-2" : ""}`}>
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <Crown className="h-4 w-4 text-white" />
          </div>
          {!collapsed && (
            <div>
              <p className="text-sm font-bold leading-tight">K-TenderEval</p>
              <p className="text-[10px] text-white/50 leading-tight">Admin Portal</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-1">
          {!collapsed && (
            <p className="px-3 text-[10px] uppercase tracking-wider text-white/40 font-semibold mb-2">
              Admin Menu
            </p>
          )}
          {navItems.map((item) => {
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href}>
                <div
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer
                    ${isActive ? "bg-primary text-white" : "text-white/70 hover:bg-white/10 hover:text-white"}
                    ${collapsed ? "justify-center px-2" : ""}
                  `}
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon className="h-4 w-4 flex-shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {!collapsed && isActive && <ChevronRight className="h-3 w-3 ml-auto flex-shrink-0" />}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom: User + Logout */}
        <div className="px-3 py-4 border-t border-white/10">
          <div className={`flex items-center gap-3 px-3 py-2 mb-2 ${collapsed ? "justify-center px-2" : ""}`}>
            <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold">{user?.name?.charAt(0) || "A"}</span>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-medium truncate">{user?.name || "Admin"}</p>
                <p className="text-[10px] text-white/50 truncate">{user?.email || ""}</p>
              </div>
            )}
          </div>
          <button
            onClick={logout}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors w-full
              ${collapsed ? "justify-center px-2" : ""}
            `}
            title={collapsed ? "Logout" : undefined}
          >
            <LogOut className="h-4 w-4 flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex items-center justify-center py-2 border-t border-white/10 text-white/40 hover:text-white transition-colors"
        >
          <ChevronRight className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </aside>
    </>
  );
}
