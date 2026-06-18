import { useListReviews, useSubmitReview, getListReviewsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfidenceBar } from "@/components/ui/confidence-bar";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, MessageSquare } from "lucide-react";

export default function ReviewQueue() {
  const { data, isLoading } = useListReviews();
  const submitReview = useSubmitReview();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleReview = (id: number, action: "approve" | "reject" | "request_clarification") => {
    submitReview.mutate({ id, data: { action, reviewedBy: "Reviewer" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListReviewsQueryKey() });
        toast({ title: `Review ${action === "request_clarification" ? "clarification requested" : action + "d"}` });
      },
    });
  };

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="review-page">
      <div>
        <h1 className="text-xl font-bold">Manual Review Queue</h1>
        <p className="text-sm text-muted-foreground">Evaluations with low confidence requiring human review</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : !data?.length ? (
        <Card className="border-border"><CardContent className="py-16 text-center text-muted-foreground">
          <CheckCircle className="h-10 w-10 mx-auto mb-3 text-emerald-500 opacity-50" />
          No pending reviews — all evaluations are clear.
        </CardContent></Card>
      ) : (
        <div className="rounded-xl border border-border bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-gray-50/50">
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Bidder</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Tender</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Confidence</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Reason</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
                    <td className="px-4 py-3 font-medium text-sm">{item.bidderName}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{item.tenderTitle}</td>
                    <td className="px-4 py-3 w-40">
                      <ConfidenceBar value={item.confidence} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs">{item.reason ?? "Low confidence"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => handleReview(item.id, "approve")}
                          disabled={submitReview.isPending}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-200 text-red-600 hover:bg-red-50"
                          onClick={() => handleReview(item.id, "reject")}
                          disabled={submitReview.isPending}
                        >
                          <XCircle className="h-3 w-3 mr-1" />Reject
                        </Button>
                        <Button
                          size="sm"
                          className="bg-orange-500 hover:bg-orange-600 text-white"
                          onClick={() => handleReview(item.id, "request_clarification")}
                          disabled={submitReview.isPending}
                        >
                          <MessageSquare className="h-3 w-3 mr-1" />Clarify
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
