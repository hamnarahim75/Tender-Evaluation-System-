import { useState } from "react";
import { useListReviews, useListBidders, useListTenders } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, ClipboardCheck, TrendingUp, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";

export default function AdminEvaluationsPage() {
  const { data: reviews, isLoading: reviewsLoading } = useListReviews();
  const { data: bidders } = useListBidders();
  const { data: tenders } = useListTenders();
  const [search, setSearch] = useState("");

  const totalBidders = bidders?.length ?? 0;
  const totalReviews = reviews?.length ?? 0;
  const pendingReviews = reviews?.filter(r => r.status === "needs_review").length ?? 0;
  const completedReviews = reviews?.filter(r => r.status === "approved" || r.status === "rejected").length ?? 0;

  const filtered = reviews?.filter(r =>
    r.bidderName?.toLowerCase().includes(search.toLowerCase()) ||
    r.tenderTitle?.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Evaluation Monitoring</h1>
        <p className="text-sm text-muted-foreground">Track AI and manual evaluations across the system</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Total Bidders</span>
            <ClipboardCheck className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold">{totalBidders}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Total Reviews</span>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold">{totalReviews}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Pending</span>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold">{pendingReviews}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Completed</span>
            <ClipboardCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold">{completedReviews}</p>
        </CardContent></Card>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search evaluations..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
      </div>

      <Card className="border shadow-sm">
        <CardContent className="p-0">
          {reviewsLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Bidder</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Tender</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Confidence</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{r.bidderName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.tenderTitle}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={`text-[10px] capitalize ${
                          r.status === "approved" ? "bg-emerald-50 text-emerald-700" :
                          r.status === "rejected" ? "bg-red-50 text-red-700" :
                          "bg-orange-50 text-orange-700"
                        }`}>
                          {r.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">{r.confidence}%</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
