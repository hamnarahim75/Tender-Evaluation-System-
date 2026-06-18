import { useState } from "react";
import { useListBidders, useListBidderDocuments } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScanLine, FileText, CheckCircle, Clock, AlertTriangle } from "lucide-react";

function DocumentRow({ bidderId }: { bidderId: number }) {
  const { data: docs, isLoading } = useListBidderDocuments(bidderId);
  if (isLoading) return null;
  return (
    <>
      {docs?.map((doc) => (
        <tr key={doc.id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
          <td className="px-4 py-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{doc.filename}</span>
            </div>
          </td>
          <td className="px-4 py-3 text-muted-foreground">Bidder #{doc.bidderId}</td>
          <td className="px-4 py-3">
            <Badge variant="outline" className={`text-[10px] capitalize ${
              doc.ocrStatus === "completed" ? "bg-emerald-50 text-emerald-700" :
              doc.ocrStatus === "processing" ? "bg-amber-50 text-amber-700" :
              doc.ocrStatus === "failed" ? "bg-red-50 text-red-700" :
              "bg-gray-50 text-gray-600"
            }`}>
              {doc.ocrStatus}
            </Badge>
          </td>
          <td className="px-4 py-3 text-muted-foreground">{doc.pagesProcessed ?? "N/A"}</td>
          <td className="px-4 py-3 text-muted-foreground">{doc.extractionConfidence ? `${doc.extractionConfidence.toFixed(1)}%` : "N/A"}</td>
        </tr>
      ))}
    </>
  );
}

export default function AdminOcrPage() {
  const { data: bidders, isLoading } = useListBidders();
  const totalDocs = bidders?.reduce((acc, b) => acc + (b.documentsCount ?? 0), 0) ?? 0;

  const ocrStats = {
    completed: bidders?.reduce((acc, b) => acc + (b.documentsCount ?? 0), 0) ?? 0,
    processing: 0,
    pending: 0,
    failed: 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">OCR Monitoring</h1>
        <p className="text-sm text-muted-foreground">Monitor document processing status and OCR performance</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Total Documents</span>
            <FileText className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold">{totalDocs}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Completed</span>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold">{ocrStats.completed}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Processing</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold">{ocrStats.processing}</p>
        </CardContent></Card>
        <Card className="border shadow-sm"><CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Failed</span>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <p className="text-2xl font-bold">{ocrStats.failed}</p>
        </CardContent></Card>
      </div>

      <Card className="border shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Document</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Bidder</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">OCR Status</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Pages</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {bidders?.map((b) => <DocumentRow key={b.id} bidderId={b.id} />)}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
