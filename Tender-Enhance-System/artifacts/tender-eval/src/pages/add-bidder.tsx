import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useCreateBidder, useGetTender, getListTenderBiddersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Users, Upload } from "lucide-react";

export default function AddBidder() {
  const { id } = useParams<{ id: string }>();
  const tenderId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createBidder = useCreateBidder();
  const { data: tender } = useGetTender(tenderId);
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [submission, setSubmission] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createBidder.mutate(
      { data: { tenderId, name, email: email || undefined, company: company || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTenderBiddersQueryKey(tenderId) });
          toast({ title: "Bidder added successfully" });
          setLocation(`/tenders/${tenderId}`);
        },
      }
    );
  };

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="add-bidder-page">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => setLocation(`/tenders/${tenderId}`)}
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border hover:bg-accent transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          </button>
          <h1 className="text-xl font-bold">Add Bidder</h1>
        </div>
        <p className="text-sm text-muted-foreground ml-10">
          Adding submission for: <span className="font-semibold text-foreground">{tender?.title}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Bidder Details */}
        <div className="rounded-xl border border-border bg-white p-6">
          <div className="flex items-center gap-2 mb-1">
            <Users className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Bidder Details</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Enter company information and paste the bidder's submission document for AI evaluation.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Company Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., TechSolutions Pvt. Ltd."
                className="h-10"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Contact Email (Optional)</Label>
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@company.com"
                className="h-10"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Company</Label>
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company name"
              className="h-10"
            />
          </div>
        </div>

        {/* Bidder Submission Document */}
        <div className="rounded-xl border border-border bg-white p-6">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Bidder Submission Document</Label>
            <p className="text-xs text-muted-foreground">
              Paste the full text of the bidder's submission. The AI will extract relevant information (turnover, certifications, project history, registrations) and evaluate eligibility.
            </p>
            <Textarea
              value={submission}
              onChange={(e) => setSubmission(e.target.value)}
              placeholder={`Annual Turnover: Rs. 12 crore for FY 2022-23
ISO 9001:2015 Certificate No. XYZ-12345, valid until Dec 2025
GST Registration: 29AAAAA0000A1Z5
Similar Projects: Supply of IT equipment worth Rs. 30Cr to Dept of Education (2020),
...`}
              className="min-h-[200px] resize-none font-mono text-sm"
            />
          </div>
        </div>

        {/* What to Include */}
        <div className="rounded-xl border border-border bg-white p-6">
          <h3 className="text-sm font-semibold mb-3">What information to include:</h3>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">&bull;</span>
              Annual turnover figures for the past 3 years
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">&bull;</span>
              GST registration number and status
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">&bull;</span>
              ISO or other certifications (certificate numbers and validity dates)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">&bull;</span>
              List of similar projects completed (value, client, year)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">&bull;</span>
              Any other company registration or license information
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => setLocation(`/tenders/${tenderId}`)}>
            Cancel
          </Button>
          <Button type="submit" disabled={createBidder.isPending || !name} className="bg-primary hover:bg-primary/90">
            {createBidder.isPending ? "Adding..." : "Add Bidder"}
          </Button>
        </div>
      </form>
    </div>
  );
}
