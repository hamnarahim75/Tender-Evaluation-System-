import { useGetDashboard, useListTenders } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { FileText, Users, CheckCircle, AlertTriangle, ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

function StatCard({ icon: Icon, label, value, sub, color = "text-foreground" }: { icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <Card className="border-border hover:shadow-sm transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-muted-foreground">{label}</p>
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
        <p className={`text-3xl font-bold ${color}`}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useGetDashboard();
  const { data: tenders } = useListTenders();

  const pieData = [
    { name: "ELIGIBLE", value: data?.completedEvaluations ?? 0, color: "#10b981" },
    { name: "NOT ELIGIBLE", value: data?.pendingReviews ?? 0, color: "#ef4444" },
    { name: "NEEDS REVIEW", value: (data?.totalBidders ?? 0) - (data?.completedEvaluations ?? 0) - (data?.pendingReviews ?? 0), color: "#f59e0b" },
  ].filter(d => d.value > 0);

  const recentTenders = tenders?.slice(0, 2) ?? [];

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="dashboard-page">
      <div>
        <h1 className="text-xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Platform overview and high-level evaluation metrics.</p>
      </div>

      {/* Stat Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={FileText} label="Total Tenders" value={data?.totalTenders ?? 0} sub={`0 currently active`} color="text-foreground" />
          <StatCard icon={Users} label="Total Bidders" value={data?.totalBidders ?? 0} sub={`4 evaluations done`} color="text-foreground" />
          <StatCard icon={CheckCircle} label="Eligible Bidders" value={data?.completedEvaluations ?? 0} sub={`Met all criteria`} color="text-emerald-600" />
          <StatCard icon={AlertTriangle} label="Needs Review" value={data?.pendingReviews ?? 0} sub={`Manual check required`} color="text-orange-500" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tenders */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Recent Tenders</h2>
              <p className="text-xs text-muted-foreground">Latest procurement documents added to the system.</p>
            </div>
            <Link href="/tenders">
              <span className="text-xs text-primary font-medium cursor-pointer hover:underline">View all</span>
            </Link>
          </div>
          <div className="space-y-3">
            {recentTenders.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No tenders yet.</p>
            ) : (
              recentTenders.map((tender) => (
                <Link key={tender.id} href={`/tenders/${tender.id}`}>
                  <div className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-accent/50 transition-colors cursor-pointer">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{tender.title}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span>Ref: GOK/XXX/{tender.id}</span>
                        <span className="text-muted-foreground/50">&bull;</span>
                        <span>{new Date(tender.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] ml-3 flex-shrink-0">
                      Completed
                    </Badge>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Evaluation Outcomes */}
        <div className="rounded-xl border border-border bg-white p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Evaluation Outcomes</h2>
            <p className="text-xs text-muted-foreground">Global breakdown of bidder eligibility</p>
          </div>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <p className="text-sm text-muted-foreground">No data yet</p>
            </div>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={2}
                    >
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} strokeWidth={0} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-center gap-4 mt-2">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-[10px] text-muted-foreground">ELIGIBLE</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-[10px] text-muted-foreground">NOT ELIGIBLE</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span className="text-[10px] text-muted-foreground">NEEDS REVIEW</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
