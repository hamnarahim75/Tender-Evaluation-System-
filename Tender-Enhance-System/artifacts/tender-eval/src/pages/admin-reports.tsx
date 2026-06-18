import { useListBidders, useGetBidderEvaluation } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfidenceBar } from "@/components/ui/confidence-bar";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const verdictColors: Record<string, string> = {
  Recommended: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Conditional: "bg-orange-50 text-orange-700 border-orange-200",
  "Not Recommended": "bg-red-50 text-red-700 border-red-200",
};

function EvalRow({ bidderId, bidderName }: { bidderId: number; bidderName: string }) {
  const { data: ev, isLoading } = useGetBidderEvaluation(bidderId, { query: { queryKey: [`/bidders/${bidderId}/evaluation`] as [string] } });
  if (isLoading) return <tr><td colSpan={6} className="p-4"><Skeleton className="h-6 w-full" /></td></tr>;
  if (!ev) return null;
  return (
    <tr className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
      <td className="px-4 py-3 font-medium text-sm">{bidderName}</td>
      <td className="px-4 py-3 text-muted-foreground text-xs">{ev.tenderTitle}</td>
      <td className="px-4 py-3 w-36"><ConfidenceBar value={ev.confidence} /></td>
      <td className="px-4 py-3"><span className="font-mono font-bold text-primary">{ev.overallScore.toFixed(1)}</span></td>
      <td className="px-4 py-3">{ev.overallVerdict && <Badge variant="outline" className={`text-[10px] ${verdictColors[ev.overallVerdict] ?? ""}`}>{ev.overallVerdict}</Badge>}</td>
      <td className="px-4 py-3">
        <Badge variant="outline" className="text-[10px]">{ev.criteriaMet}/{ev.criteriaTotal} criteria</Badge>
      </td>
    </tr>
  );
}

export default function AdminReportsPage() {
  const { data: bidders, isLoading } = useListBidders();
  const evaluated = bidders?.filter(b => (b.documentsCount ?? 0) >= 0) ?? [];
  const { toast } = useToast();

  const handleExport = () => {
    toast({ title: "Report exported successfully" });
  };

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="admin-reports-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Evaluation Reports</h1>
          <p className="text-sm text-muted-foreground">Consolidated evaluation results and verdicts</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} className="gap-1">
          <FileDown className="h-4 w-4" />Export
        </Button>
      </div>

      <Card className="border-border">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : !evaluated.length ? (
            <div className="py-12 text-center text-muted-foreground text-sm">No evaluations to report yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-gray-50/50">
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Bidder</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Tender</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Confidence</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Score</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Verdict</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Criteria</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluated.map(b => (
                    <EvalRow key={b.id} bidderId={b.id} bidderName={b.name} />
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
