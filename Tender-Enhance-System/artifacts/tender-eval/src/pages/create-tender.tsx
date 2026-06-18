import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateTender, getListTendersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, FileText } from "lucide-react";

export default function CreateTender() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createTender = useCreateTender();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [refNumber, setRefNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [documentText, setDocumentText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTender.mutate(
      {
        data: {
          title,
          description: description || undefined,
          status: "draft" as const,
          deadline: undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTendersQueryKey() });
          toast({ title: "Tender created successfully" });
          setLocation("/tenders");
        },
      }
    );
  };

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="create-tender-page">
      {/* Back + Title */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => setLocation("/tenders")}
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border hover:bg-accent transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          </button>
          <h1 className="text-xl font-bold">Create Tender</h1>
        </div>
        <p className="text-sm text-muted-foreground ml-10">Add a new procurement document to the system.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Tender Details */}
        <div className="rounded-xl border border-border bg-white p-6">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Tender Details</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Enter the metadata and paste the raw text of the tender document for AI extraction.
          </p>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Tender Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Supply of IT Equipment for Dept of Health"
                className="h-10"
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Reference Number</Label>
                <Input
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="e.g., GOK/IT/2023-24/001"
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Department</Label>
                <Input
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Dept of Health"
                  className="h-10"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Brief Description (Optional)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summary of the procurement..."
                className="min-h-[80px] resize-none"
              />
            </div>
          </div>
        </div>

        {/* Tender Document Text */}
        <div className="rounded-xl border border-border bg-white p-6">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Tender Document Text</Label>
            <p className="text-xs text-muted-foreground">
              Paste the full text of the tender document here. The AI will extract eligibility criteria from this text.
            </p>
            <Textarea
              value={documentText}
              onChange={(e) => setDocumentText(e.target.value)}
              placeholder="1. Minimum eligibility criteria...\n2. Financial requirements..."
              className="min-h-[200px] resize-none font-mono text-sm"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/tenders")}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createTender.isPending || !title}
            className="bg-primary hover:bg-primary/90"
          >
            {createTender.isPending ? "Creating..." : "Create Tender"}
          </Button>
        </div>
      </form>
    </div>
  );
}
