import { Link } from "wouter";
import { useGetAdminStats } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, FileText, CheckCircle, Clock, Server, BarChart3, ArrowRight } from "lucide-react";

function StatTile({ icon: Icon, label, value, color = "text-foreground" }: { icon: React.ElementType; label: string; value: string | number; color?: string }) {
  return (
    <Card className="border-border hover:shadow-sm transition-shadow">
      <CardContent className="p-5 flex items-center gap-4">
        <div className="h-10 w-10 rounded-lg bg-gray-50 border border-border flex items-center justify-center flex-shrink-0">
          <Icon className={`h-5 w-5 ${color}`} />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminPortal() {
  const { data, isLoading } = useGetAdminStats();

  const navCards = [
    { href: "/admin/users", icon: Users, label: "User Management", description: "Manage system users and roles" },
    { href: "/admin/reports", icon: BarChart3, label: "Reports", description: "View and export evaluation reports" },
    { href: "/admin/audit-logs", icon: CheckCircle, label: "Audit Logs", description: "System-wide audit trail" },
  ];

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="admin-page">
      <div>
        <h1 className="text-xl font-bold">Admin Portal</h1>
        <p className="text-sm text-muted-foreground">System administration and monitoring</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatTile icon={Users} label="Total Users" value={data?.totalUsers ?? 0} />
          <StatTile icon={FileText} label="Total Tenders" value={data?.totalTenders ?? 0} />
          <StatTile icon={Users} label="Total Bidders" value={data?.totalBidders ?? 0} />
          <StatTile icon={CheckCircle} label="Evaluations" value={data?.totalEvaluations ?? 0} color="text-emerald-600" />
          <StatTile icon={Clock} label="Pending Reviews" value={data?.pendingReviews ?? 0} color="text-orange-500" />
          <StatTile icon={Server} label="System Uptime" value={data?.systemUptime ?? "—"} color="text-blue-500" />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {navCards.map((nc) => (
          <Link key={nc.href} href={nc.href}>
            <Card className="border-border cursor-pointer hover:shadow-sm transition-shadow h-full">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <nc.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">{nc.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{nc.description}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
