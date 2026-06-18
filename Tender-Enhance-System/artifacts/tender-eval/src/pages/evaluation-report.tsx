import { useParams, useLocation } from "wouter";
import { useGetTender, useListCriteria, useListTenderBidders, useGetTenderRankings } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Download, FileText, CheckCircle, XCircle, AlertTriangle, Users } from "lucide-react";

const typeColors: Record<string, string> = {
  Financial: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Technical: "bg-blue-50 text-blue-700 border-blue-200",
  Compliance: "bg-orange-50 text-orange-700 border-orange-200",
  eligibility: "bg-emerald-50 text-emerald-700 border-emerald-200",
  experience: "bg-blue-50 text-blue-700 border-blue-200",
  financial: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const importanceColors: Record<string, string> = {
  MANDATORY: "bg-red-50 text-red-700 border-red-200",
};

export default function EvaluationReport() {
  const { id } = useParams<{ id: string }>();
  const tenderId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: tender, isLoading: tenderLoading } = useGetTender(tenderId);
  const { data: criteria, isLoading: criteriaLoading } = useListCriteria(tenderId);
  const { data: bidders, isLoading: biddersLoading } = useListTenderBidders(tenderId);
  const { data: rankings } = useGetTenderRankings(tenderId);

  const totalBidders = bidders?.length ?? 0;
  const eligible = rankings?.filter(r => r.overallScore >= 60).length ?? 0;
  const notEligible = rankings?.filter(r => r.overallScore < 60).length ?? 0;
  const needsReview = rankings?.filter(r => r.overallScore >= 40 && r.overallScore < 60).length ?? 0;

  const handleExport = async () => {
    // For each bidder with an evaluation, generate a PDF report
    if (rankings && rankings.length > 0) {
      toast({ title: "Generating PDF reports..." });
      const token = localStorage.getItem("user_token") || localStorage.getItem("admin_token");
      for (const r of rankings) {
        try {
          // First trigger evaluation for this bidder to get evaluation ID
          const evalRes = await fetch(`/api/bidders/${r.bidderId}/evaluation`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const evalData = await evalRes.json();
          if (evalData.id) {
            await fetch(`/api/reports/generate/${evalData.id}`, {
              method: "POST",
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
          }
        } catch {
          // Continue with other bidders
        }
      }
      toast({ title: "All PDF reports generated" });
    } else {
      toast({ title: "No evaluation data to export", variant: "destructive" });
    }
  };

  if (tenderLoading) {
    return <div className="py-6"><Skeleton className="h-24 w-full" /></div>;
  }
  if (!tender) return <div className="py-6 text-muted-foreground">Tender not found.</div>;

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="evaluation-report-page">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => setLocation(`/tenders/${tenderId}`)}
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border hover:bg-accent transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          </button>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-bold">Evaluation Report</h1>
          </div>
        </div>
        <div className="ml-10 flex items-center gap-2 text-sm text-muted-foreground">
          <span>{tender.title}</span>
          <span className="text-muted-foreground/50">&bull;</span>
          <span>Ref: {tender.id ? `GOK/XXX/${tender.id}` : "N/A"}</span>
          <span className="text-muted-foreground/50">&bull;</span>
          <span>{new Date(tender.createdAt).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Bidders</p>
          <p className="text-3xl font-bold text-foreground">{totalBidders}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Eligible</p>
          <p className="text-3xl font-bold text-emerald-600">{eligible}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Not Eligible</p>
          <p className="text-3xl font-bold text-red-500">{notEligible}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Needs Review</p>
          <p className="text-3xl font-bold text-orange-500">{needsReview}</p>
        </div>
      </div>

      {/* Eligibility Criteria */}
      <div className="rounded-xl border border-border bg-white p-6">
        <h2 className="text-sm font-semibold mb-1">Eligibility Criteria</h2>
        <p className="text-xs text-muted-foreground mb-4">
          {criteria?.length ?? 0} criteria extracted from the tender document.
        </p>
        {criteriaLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : !criteria?.length ? (
          <p className="text-sm text-muted-foreground text-center py-8">No criteria extracted yet.</p>
        ) : (
          <div className="space-y-3">
            {criteria.map((c, idx) => (
              <div key={c.id} className="flex items-start gap-3 py-3 border-b border-border last:border-0">
                <span className="text-xs text-muted-foreground w-5 flex-shrink-0 mt-0.5">{idx + 1}.</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm">{c.name}</span>
                    <Badge variant="outline" className={`text-[10px] capitalize ${typeColors[c.type] ?? "bg-gray-50 text-gray-700"}`}>
                      {c.type}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200">
                      MANDATORY
                    </Badge>
                  </div>
                  {c.description && (
                    <p className="text-xs text-muted-foreground mt-1">{c.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" onClick={() => setLocation(`/tenders/${tenderId}`)}>
          Back to Tender
        </Button>
        <Button onClick={handleExport} className="bg-primary hover:bg-primary/90 gap-2">
          <Download className="h-4 w-4" /> Export Report
        </Button>
      </div>
    </div>
  );
}
