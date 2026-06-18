import { useGetAnalyticsSummary, useGetMonthlyTrend, useGetTenderStatusDistribution } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { TrendingUp, BarChart3, PieChartIcon } from "lucide-react";

const COLORS = ["#10b981", "#f59e0b", "#ef4444", "#6366f1", "#8b5cf6", "#ec4899"];

export default function AdminAnalyticsPage() {
  const { data: summary, isLoading: summaryLoading } = useGetAnalyticsSummary();
  const { data: monthlyTrend, isLoading: trendLoading } = useGetMonthlyTrend();
  const { data: statusDist, isLoading: distLoading } = useGetTenderStatusDistribution();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Evaluation performance and system insights</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Total Evaluations</span>
            <BarChart3 className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold">{summary?.totalEvaluations ?? 0}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Eligibility Rate</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold">{summary?.eligibilityRate ?? 0}%</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Review Cases</span>
            <PieChartIcon className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold">{summary?.reviewCases ?? 0}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Avg Confidence</span>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold">{summary?.avgConfidence ?? 0}%</p>
        </CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border shadow-sm">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold mb-4">Monthly Evaluation Trend</h3>
            {trendLoading ? <Skeleton className="h-64 w-full" /> : (
              <ResponsiveContainer width="100%" height={256}>
                <BarChart data={monthlyTrend ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="evaluations" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="approved" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="rejected" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border shadow-sm">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold mb-4">Tender Status Distribution</h3>
            {distLoading ? <Skeleton className="h-64 w-full" /> : (
              <ResponsiveContainer width="100%" height={256}>
                <PieChart>
                  <Pie
                    data={statusDist ?? []}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="status"
                  >
                    {(statusDist ?? []).map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
