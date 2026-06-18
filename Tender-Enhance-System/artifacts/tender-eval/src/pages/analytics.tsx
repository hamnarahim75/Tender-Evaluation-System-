import { useGetAnalyticsSummary, useGetMonthlyTrend, useGetTenderStatusDistribution } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { TrendingUp, CheckCircle, Clock, Activity } from "lucide-react";
import { ConfidenceBar } from "@/components/ui/confidence-bar";

const PIE_COLORS = ["#3b82f6", "#10b981", "#ef4444", "#f59e0b"];

export default function Analytics() {
  const { data: summary, isLoading: summaryLoading } = useGetAnalyticsSummary();
  const { data: trend, isLoading: trendLoading } = useGetMonthlyTrend();
  const { data: statusDist, isLoading: statusLoading } = useGetTenderStatusDistribution();

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="analytics-page">
      <div>
        <h1 className="text-xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Evaluation performance and tender insights</p>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <Card className="border-border">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">Total Evaluations</p>
                  <Activity className="h-4 w-4 text-primary" />
                </div>
                <p className="text-3xl font-bold">{summary?.totalEvaluations ?? 0}</p>
              </CardContent>
            </Card>
            <Card className="border-border">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">Eligibility Rate</p>
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="text-3xl font-bold">{summary?.eligibilityRate ?? 0}%</p>
              </CardContent>
            </Card>
            <Card className="border-border">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">Review Cases</p>
                  <Clock className="h-4 w-4 text-orange-500" />
                </div>
                <p className="text-3xl font-bold">{summary?.reviewCases ?? 0}</p>
              </CardContent>
            </Card>
            <Card className="border-border">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">Avg Confidence</p>
                  <TrendingUp className="h-4 w-4 text-primary" />
                </div>
                <p className="text-3xl font-bold mb-2">{summary?.avgConfidence ?? 0}%</p>
                <ConfidenceBar value={summary?.avgConfidence ?? 0} showLabel={false} size="sm" />
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Monthly Trend */}
      <Card className="border-border">
        <CardContent className="p-5">
          <h2 className="text-sm font-semibold mb-4">Monthly Evaluation Trend</h2>
          {trendLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={trend ?? []} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 12 }}
                  labelStyle={{ color: "#1e293b" }}
                />
                <Bar dataKey="evaluations" name="Total" fill="#94a3b8" radius={[2, 2, 0, 0]} />
                <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[2, 2, 0, 0]} />
                <Bar dataKey="rejected" name="Rejected" fill="#ef4444" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Tender Status Distribution */}
      <Card className="border-border">
        <CardContent className="p-5">
          <h2 className="text-sm font-semibold mb-4">Tender Status Distribution</h2>
          <div className="flex items-center justify-center">
            {statusLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={statusDist?.filter(s => s.count > 0) ?? []}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ status, count }) => `${status} (${count})`}
                    labelLine={false}
                  >
                    {(statusDist ?? []).map((entry, i) => (
                      <Cell key={entry.status} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend formatter={(v) => <span style={{ color: "#64748b", fontSize: 12 }}>{v}</span>} />
                  <Tooltip
                    contentStyle={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
