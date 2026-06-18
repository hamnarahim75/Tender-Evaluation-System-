import { useState } from "react";
import { useListUsers, useGetAdminStats } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Users, FileText, UserCheck, ClipboardCheck, BarChart3,
  Activity, Clock, TrendingUp, AlertTriangle
} from "lucide-react";
import { Link } from "wouter";

export default function AdminDashboardPage() {
  const { data: users, isLoading: usersLoading } = useListUsers();
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const [activeTab, setActiveTab] = useState("overview");

  const activeUsers = users?.filter(u => u.status === "active").length ?? 0;
  const totalUsers = users?.length ?? 0;

  const kpiCards = [
    { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Active Users", value: activeUsers, icon: UserCheck, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Total Tenders", value: stats?.totalTenders ?? 0, icon: FileText, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Total Evaluations", value: stats?.totalEvaluations ?? 0, icon: ClipboardCheck, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Total Reports", value: stats?.pendingReviews ?? 0, icon: BarChart3, color: "text-rose-600", bg: "bg-rose-50" },
    { label: "System Uptime", value: stats?.systemUptime ?? "0h", icon: Clock, color: "text-cyan-600", bg: "bg-cyan-50" },
  ];

  const recentActivities = [
    { action: "User Login", user: "Priya Sharma", time: "2 min ago", status: "success" },
    { action: "Tender Created", user: "System", time: "15 min ago", status: "success" },
    { action: "Evaluation Completed", user: "AI Engine", time: "1 hr ago", status: "success" },
    { action: "Password Reset", user: "Rajesh Kumar", time: "2 hr ago", status: "warning" },
    { action: "Audit Log Exported", user: "Admin", time: "3 hr ago", status: "success" },
  ];

  if (statsLoading || usersLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">System overview and monitoring metrics</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpiCards.map((card) => (
          <Card key={card.label} className="border shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">{card.label}</span>
                <div className={`p-1.5 rounded-md ${card.bg}`}>
                  <card.icon className={`h-4 w-4 ${card.color}`} />
                </div>
              </div>
              <p className="text-2xl font-bold">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        {["overview", "health", "activities"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors capitalize
              ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Activities */}
          <Card className="border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">Recent Activities</h3>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="space-y-3">
                {recentActivities.map((activity, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                    <div className={`h-2 w-2 rounded-full flex-shrink-0 ${activity.status === "success" ? "bg-emerald-500" : "bg-amber-500"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{activity.action}</p>
                      <p className="text-xs text-muted-foreground">by {activity.user}</p>
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0">{activity.time}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* System Alerts */}
          <Card className="border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">System Alerts</h3>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">Pending Review Alert</p>
                    <p className="text-xs text-amber-600">{stats?.pendingReviews ?? 0} evaluations require manual review</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <TrendingUp className="h-4 w-4 text-emerald-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-emerald-800">System Healthy</p>
                    <p className="text-xs text-emerald-600">All services are running normally</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "health" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border shadow-sm">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-4">Database Status</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Connection</span>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 text-[10px]">Connected</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Response Time</span>
                  <span className="text-sm font-medium">12ms</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Active Queries</span>
                  <span className="text-sm font-medium">3</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border shadow-sm">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-4">API Server</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 text-[10px]">Online</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Uptime</span>
                  <span className="text-sm font-medium">{stats?.systemUptime}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Requests/min</span>
                  <span className="text-sm font-medium">42</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border shadow-sm">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-4">OCR Engine</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 text-[10px]">Active</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Queue Size</span>
                  <span className="text-sm font-medium">0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Avg. Processing</span>
                  <span className="text-sm font-medium">2.3s</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "activities" && (
        <Card className="border shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold">All System Activities</h3>
              <Link href="/admin/audit-logs">
                <span className="text-xs text-primary hover:underline cursor-pointer">View All Audit Logs</span>
              </Link>
            </div>
            <div className="space-y-3">
              {recentActivities.map((activity, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                  <div className={`h-2 w-2 rounded-full flex-shrink-0 ${activity.status === "success" ? "bg-emerald-500" : "bg-amber-500"}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">by {activity.user}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
