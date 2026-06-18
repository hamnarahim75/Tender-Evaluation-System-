import { useState, useRef } from "react";
import { useParams, Link, useLocation } from "wouter";
import {
  useGetBidder, useGetBidderEvaluation, useListCriterionEvaluations,
  useListBidderDocuments, useTriggerEvaluation,
  getGetBidderEvaluationQueryKey, getListCriterionEvaluationsQueryKey, getListBidderDocumentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ConfidenceBar } from "@/components/ui/confidence-bar";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ChevronDown, ChevronRight, Play, FileUp, Cpu, CheckCircle, AlertTriangle, XCircle, Minus, FileText, Download, RefreshCw } from "lucide-react";

const statusIcon: Record<string, React.ElementType> = {
  verified: CheckCircle,
  missing: XCircle,
  partial: AlertTriangle,
  not_applicable: Minus,
  eligible: CheckCircle,
  not_eligible: XCircle,
  needs_review: AlertTriangle,
};
const statusColor: Record<string, string> = {
  verified: "text-emerald-600",
  missing: "text-red-500",
  partial: "text-orange-500",
  not_applicable: "text-muted-foreground",
  eligible: "text-emerald-600",
  not_eligible: "text-red-500",
  needs_review: "text-orange-500",
};
const statusBg: Record<string, string> = {
  verified: "bg-emerald-50 border-emerald-200",
  missing: "bg-red-50 border-red-200",
  partial: "bg-orange-50 border-orange-200",
  not_applicable: "bg-gray-50 border-gray-200",
  eligible: "bg-emerald-50 border-emerald-200",
  not_eligible: "bg-red-50 border-red-200",
  needs_review: "bg-orange-50 border-orange-200",
};
const evalStatusColors: Record<string, string> = {
  pending: "bg-gray-100 text-gray-600",
  completed: "bg-emerald-50 text-emerald-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  needs_review: "bg-orange-50 text-orange-700",
};
const ocrStatusColors: Record<string, string> = {
  pending: "bg-gray-100 text-gray-600",
  processing: "bg-orange-50 text-orange-700",
  completed: "bg-emerald-50 text-emerald-700",
  failed: "bg-red-50 text-red-700",
  needs_review: "bg-orange-50 text-orange-700",
};

// Multi-format support: all allowed file extensions
const ALLOWED_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".rtf", ".txt",
  ".xls", ".xlsx", ".csv",
  ".jpg", ".jpeg", ".png", ".tif", ".tiff",
];

export default function BidderDetail() {
  const { id } = useParams<{ id: string }>();
  const bidderId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const { data: bidder, isLoading: bidderLoading } = useGetBidder(bidderId);
  const { data: evaluation, isLoading: evalLoading } = useGetBidderEvaluation(bidderId);
  const { data: criterionEvals, isLoading: criteriaLoading } = useListCriterionEvaluations(bidderId);
  const { data: documents, isLoading: docsLoading } = useListBidderDocuments(bidderId);
  const queryClient = useQueryClient();
  const triggerEval = useTriggerEvaluation();
  const { toast } = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [openCriteria, setOpenCriteria] = useState<Record<number, boolean>>({});
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleEvaluate = () => {
    triggerEval.mutate({ id: bidderId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBidderEvaluationQueryKey(bidderId) });
        queryClient.invalidateQueries({ queryKey: getListCriterionEvaluationsQueryKey(bidderId) });
        queryClient.invalidateQueries({ queryKey: getListBidderDocumentsQueryKey(bidderId) });
        toast({ title: "Evaluation complete" });
      },
      onError: () => toast({ title: "Evaluation failed", variant: "destructive" }),
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      toast({
        title: "Unsupported file type",
        description: `Allowed formats: ${ALLOWED_EXTENSIONS.join(", ")}`,
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({ title: "No file selected", variant: "destructive" });
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("bidderId", String(bidderId));

    try {
      const token = localStorage.getItem("user_token") || localStorage.getItem("admin_token");
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }

      queryClient.invalidateQueries({ queryKey: getListBidderDocumentsQueryKey(bidderId) });
      setUploadOpen(false);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast({ title: "Document uploaded", description: "Text extraction will begin automatically." });
    } catch (error: any) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleProcess = async (docId: number) => {
    try {
      const res = await fetch(`/api/documents/${docId}/process`, { method: "POST" });
      if (!res.ok) throw new Error("Processing failed");
      setTimeout(() => queryClient.invalidateQueries({ queryKey: getListBidderDocumentsQueryKey(bidderId) }), 2500);
      toast({ title: "OCR processing started" });
    } catch {
      toast({ title: "Processing failed", variant: "destructive" });
    }
  };

  const handleGenerateReport = async () => {
    if (!evaluation?.id) {
      toast({ title: "No evaluation found. Run evaluation first.", variant: "destructive" });
      return;
    }
    try {
      const token = localStorage.getItem("user_token") || localStorage.getItem("admin_token");
      const res = await fetch(`/api/reports/generate/${evaluation.id}`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Report generation failed");
      toast({ title: "PDF report generated successfully" });
    } catch {
      toast({ title: "Report generation failed", variant: "destructive" });
    }
  };

  const handleDownloadReport = async () => {
    if (!evaluation?.id) return;
    try {
      const token = localStorage.getItem("user_token") || localStorage.getItem("admin_token");
      const res = await fetch(`/api/reports/download/${evaluation.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `evaluation-report-${bidderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    }
  };

  const toggleCriterion = (id: number) => setOpenCriteria(prev => ({ ...prev, [id]: !prev[id] }));

  if (bidderLoading) return <div className="py-6"><Skeleton className="h-24 w-full mb-4" /></div>;
  if (!bidder) return <div className="py-6 text-muted-foreground">Bidder not found.</div>;

  const eligibleCount = criterionEvals?.filter(ce => ce.status === "verified").length ?? 0;
  const notEligibleCount = criterionEvals?.filter(ce => ce.status === "missing").length ?? 0;
  const needsReviewCount = criterionEvals?.filter(ce => ce.status === "partial").length ?? 0;
  const overallScore = evaluation?.overallScore ?? 0;

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="bidder-detail-page">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <button onClick={() => setLocation("/bidders")} className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border hover:bg-accent transition-colors">
            <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          </button>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-xl font-bold">{bidder.name}</h1>
            <Badge variant="outline" className={`text-[10px] ${evalStatusColors[evaluation?.status ?? "pending"] ?? ""}`}>
              {evaluation?.status?.replace("_", " ") ?? "Pending"}
            </Badge>
          </div>
        </div>
        <div className="ml-10 flex items-center gap-2 text-xs text-muted-foreground">
          {bidder.email && <span>{bidder.email}</span>}
          {bidder.company && <><span className="text-muted-foreground/50">&bull;</span><span>{bidder.company}</span></>}
          <span className="text-muted-foreground/50">&bull;</span>
          <span>Tender #{bidder.tenderId}</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Eligible Criteria</p>
          <p className="text-3xl font-bold text-emerald-600">{eligibleCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Not Eligible</p>
          <p className="text-3xl font-bold text-red-500">{notEligibleCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Needs Review</p>
          <p className="text-3xl font-bold text-orange-500">{needsReviewCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Overall Score</p>
          <p className="text-3xl font-bold text-foreground">{overallScore.toFixed(1)}%</p>
        </div>
      </div>

      {/* Evaluation Summary */}
      {evaluation && (
        <div className="rounded-xl border border-border bg-white p-6">
          <h2 className="text-sm font-semibold mb-3">Evaluation Summary</h2>
          <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line mb-4">
            {evaluation.aiSummary || `Bidder evaluation complete. ${eligibleCount} criteria met, ${notEligibleCount} failed, ${needsReviewCount} require manual review.`}
          </p>
          <div className="flex items-center gap-2">
            {evaluation.overallVerdict && (
              <Badge variant="outline" className={`text-xs ${evaluation.overallVerdict === "Qualified" ? "bg-emerald-50 text-emerald-700" : evaluation.overallVerdict === "Disqualified" ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-700"}`}>
                {evaluation.overallVerdict}
              </Badge>
            )}
            {evaluation.reviewReason && (
              <span className="text-xs text-orange-600">{evaluation.reviewReason}</span>
            )}
          </div>
        </div>
      )}

      {/* Criterion-Level Evaluation */}
      <div className="rounded-xl border border-border bg-white p-6">
        <h2 className="text-sm font-semibold mb-1">Criterion-Level Evaluation</h2>
        <p className="text-xs text-muted-foreground mb-4">Evidence-backed decision for each eligibility criterion with source tracing.</p>
        {criteriaLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : !criterionEvals?.length ? (
          <p className="text-sm text-muted-foreground text-center py-8">Run evaluation to see criterion results.</p>
        ) : (
          <div className="space-y-3">
            {criterionEvals.map((ce) => {
              const Icon = statusIcon[ce.status] ?? Minus;
              return (
                <div key={ce.id} className={`rounded-xl border ${statusBg[ce.status] ?? "border-border bg-white"} p-4`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1">
                      <Icon className={`h-4 w-4 flex-shrink-0 mt-0.5 ${statusColor[ce.status]}`} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-sm font-medium">{ce.criterionName}</span>
                          <Badge variant="outline" className={`text-[10px] capitalize ${ce.criterionType === "financial" ? "bg-emerald-50 text-emerald-700" : ce.criterionType === "technical" ? "bg-blue-50 text-blue-700" : "bg-orange-50 text-orange-700"}`}>
                            {ce.criterionType}
                          </Badge>
                          <Badge variant="outline" className={`text-[10px] capitalize ${ce.status === "verified" ? "bg-emerald-50 text-emerald-700" : ce.status === "missing" ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-700"}`}>
                            {ce.status.replace("_", " ").toUpperCase()}
                          </Badge>
                        </div>
                        {ce.extractedValue && <p className="text-xs text-foreground">Value: {ce.extractedValue}</p>}
                        {ce.evidence && <p className="text-xs text-muted-foreground mt-1">Evidence: {ce.evidence}</p>}
                        {ce.sourceDocument && <p className="text-[10px] text-muted-foreground mt-1">Source: {ce.sourceDocument}</p>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-[10px] text-muted-foreground">Confidence: {ce.confidence}%</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Documents */}
      <div className="rounded-xl border border-border bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold">Documents & OCR Status</h2>
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1">
                <FileUp className="h-3.5 w-3.5" /> Upload Document
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Upload Document</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-2">
                    Supported formats: PDF, DOC, DOCX, RTF, TXT, XLS, XLSX, CSV, JPG, PNG, TIFF
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.rtf,.txt,.xls,.xlsx,.csv,.jpg,.jpeg,.png,.tif,.tiff"
                    onChange={handleFileSelect}
                    className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90"
                  />
                </div>
                {selectedFile && (
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">{(selectedFile.size / 1024).toFixed(1)} KB - {selectedFile.type || "unknown type"}</p>
                  </div>
                )}
                <Button onClick={handleUpload} className="w-full" disabled={!selectedFile || uploading}>
                  {uploading ? "Uploading..." : "Upload & Extract Text"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {docsLoading ? (
          <div className="space-y-2">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : !documents?.length ? (
          <p className="text-sm text-muted-foreground text-center py-8">No documents uploaded. Click "Upload Document" to add files.</p>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between gap-4 py-3 border-b border-border last:border-0">
                <div className="flex items-center gap-3 flex-1">
                  <Cpu className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{doc.originalName || doc.filename}</p>
                      <Badge variant="outline" className="text-[10px] uppercase">{doc.fileType}</Badge>
                      <Badge variant="outline" className={`text-[10px] capitalize ${ocrStatusColors[doc.ocrStatus] ?? ""}`}>{doc.ocrStatus?.replace("_", " ")}</Badge>
                      {doc.status === "needs_review" && (
                        <Badge variant="outline" className="text-[10px] bg-orange-50 text-orange-700">NEEDS REVIEW</Badge>
                      )}
                    </div>
                    {doc.ocrStatus === "completed" && doc.pagesProcessed != null && (
                      <div className="mt-1 flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{doc.pagesProcessed} pages processed</span>
                        {doc.extractionConfidence != null && (
                          <span>Confidence: {doc.extractionConfidence?.toFixed(1)}%</span>
                        )}
                        {doc.ocrMethod && <span>Method: {doc.ocrMethod}</span>}
                      </div>
                    )}
                    {doc.statusReason && (
                      <p className="text-[10px] text-orange-600 mt-1">{doc.statusReason}</p>
                    )}
                  </div>
                </div>
                {(doc.ocrStatus === "pending" || doc.ocrStatus === "failed") && (
                  <Button variant="outline" size="sm" onClick={() => handleProcess(doc.id)}>
                    <Play className="h-3 w-3 mr-1" />{doc.ocrStatus === "failed" ? "Retry" : "Process"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" onClick={() => setLocation("/bidders")}>
          Back to Bidders
        </Button>
        {evaluation?.id && (
          <>
            <Button variant="outline" onClick={handleGenerateReport} className="gap-1">
              <RefreshCw className="h-4 w-4" /> Generate Report
            </Button>
            <Button variant="outline" onClick={handleDownloadReport} className="gap-1">
              <Download className="h-4 w-4" /> Download Report
            </Button>
          </>
        )}
        <Button onClick={handleEvaluate} disabled={triggerEval.isPending} className="bg-primary hover:bg-primary/90 gap-1">
          <Play className="h-4 w-4" />{triggerEval.isPending ? "Evaluating..." : "Run AI Evaluation"}
        </Button>
      </div>
    </div>
  );
}
