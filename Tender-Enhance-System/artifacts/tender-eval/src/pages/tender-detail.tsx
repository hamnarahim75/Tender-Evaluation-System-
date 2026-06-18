import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import {
  useGetTender, useListTenderBidders, useListCriteria,
  useCreateCriterion, useDeleteCriterion,
  getListCriteriaQueryKey, getListTenderBiddersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Plus, Trash2, FileText, CheckCircle, Users, AlertTriangle, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const criterionSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  weight: z.coerce.number().min(0).max(100),
  type: z.enum(["eligibility", "experience", "financial"]),
});

const typeColors: Record<string, string> = {
  eligibility: "bg-emerald-50 text-emerald-700 border-emerald-200",
  experience: "bg-blue-50 text-blue-700 border-blue-200",
  financial: "bg-emerald-50 text-emerald-700 border-emerald-200",
  compliance: "bg-orange-50 text-orange-700 border-orange-200",
  technical: "bg-blue-50 text-blue-700 border-blue-200",
};

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-600",
  open: "bg-emerald-50 text-emerald-700",
  closed: "bg-red-50 text-red-700",
  completed: "bg-emerald-50 text-emerald-700",
};

export default function TenderDetail() {
  const { id } = useParams<{ id: string }>();
  const tenderId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const { data: tender, isLoading: tenderLoading } = useGetTender(tenderId);
  const { data: bidders, isLoading: biddersLoading } = useListTenderBidders(tenderId);
  const { data: criteria, isLoading: criteriaLoading } = useListCriteria(tenderId);
  const queryClient = useQueryClient();
  const createCriterion = useCreateCriterion();
  const deleteCriterion = useDeleteCriterion();
  const { toast } = useToast();
  const [addCriterionOpen, setAddCriterionOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"criteria" | "bidders">("criteria");

  const criterionForm = useForm<z.infer<typeof criterionSchema>>({
    resolver: zodResolver(criterionSchema),
    defaultValues: { name: "", description: "", weight: 1, type: "eligibility" },
  });

  const onAddCriterion = (values: z.infer<typeof criterionSchema>) => {
    createCriterion.mutate({ data: { tenderId, ...values } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCriteriaQueryKey(tenderId) });
        setAddCriterionOpen(false);
        criterionForm.reset();
        toast({ title: "Criterion added" });
      },
    });
  };

  const handleDeleteCriterion = (id: number) => {
    deleteCriterion.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCriteriaQueryKey(tenderId) });
        toast({ title: "Criterion deleted" });
      },
    });
  };

  if (tenderLoading) return <div className="py-6"><Skeleton className="h-24 w-full" /></div>;
  if (!tender) return <div className="py-6 text-muted-foreground">Tender not found.</div>;

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="tender-detail-page">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => setLocation("/tenders")}
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border hover:bg-accent transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-muted-foreground" />
          </button>
          <h1 className="text-xl font-bold">{tender.title}</h1>
          <Badge variant="outline" className={`text-[10px] ${statusColors[tender.status] ?? ""}`}>
            {tender.status}
          </Badge>
          <Link href={`/tenders/${tenderId}/report`}>
            <Button variant="outline" size="sm" className="ml-auto gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" /> View Report
            </Button>
          </Link>
        </div>
        <div className="ml-10 flex items-center gap-2 text-xs text-muted-foreground">
          <span>Ref: GOK/XXX/{tender.id}</span>
          <span className="text-muted-foreground/50">&bull;</span>
          <span>Public Works Department</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-border">
            <button
              onClick={() => setActiveTab("criteria")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "criteria" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              Criteria
            </button>
            <button
              onClick={() => setActiveTab("bidders")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "bidders" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              Bidders
            </button>
          </div>

          {/* Criteria Tab */}
          {activeTab === "criteria" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Extracted Criteria</h2>
                  <p className="text-xs text-muted-foreground">Rules extracted by AI from the tender document.</p>
                </div>
                <Dialog open={addCriterionOpen} onOpenChange={setAddCriterionOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" className="gap-1">
                      <Plus className="h-3.5 w-3.5" /> Add Criterion
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add Evaluation Criterion</DialogTitle></DialogHeader>
                    <Form {...criterionForm}>
                      <form onSubmit={criterionForm.handleSubmit(onAddCriterion)} className="space-y-4">
                        <FormField control={criterionForm.control} name="name" render={({ field }) => (
                          <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} placeholder="e.g. GST Registration" /></FormControl></FormItem>
                        )} />
                        <FormField control={criterionForm.control} name="type" render={({ field }) => (
                          <FormItem><FormLabel>Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="eligibility">Eligibility</SelectItem>
                                <SelectItem value="experience">Experience</SelectItem>
                                <SelectItem value="financial">Financial</SelectItem>
                                <SelectItem value="compliance">Compliance</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={criterionForm.control} name="weight" render={({ field }) => (
                          <FormItem><FormLabel>Weight</FormLabel><FormControl><Input {...field} type="number" min="0" max="100" /></FormControl></FormItem>
                        )} />
                        <FormField control={criterionForm.control} name="description" render={({ field }) => (
                          <FormItem><FormLabel>Description</FormLabel><FormControl><Input {...field} placeholder="Optional description" /></FormControl></FormItem>
                        )} />
                        <Button type="submit" className="w-full" disabled={createCriterion.isPending}>Add Criterion</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              {criteriaLoading ? (
                <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
              ) : !criteria?.length ? (
                <div className="rounded-xl border border-border p-8 text-center text-muted-foreground text-sm">No criteria yet.</div>
              ) : (
                <div className="space-y-3">
                  {criteria.map((c) => (
                    <div key={c.id} className="rounded-xl border border-border bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <p className="text-sm font-medium">{c.name}</p>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <Badge variant="outline" className={`text-[10px] capitalize ${typeColors[c.type] ?? ""}`}>
                              {c.type}
                            </Badge>
                            <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200">
                              MANDATORY
                            </Badge>
                            {c.weight && c.weight > 1 && (
                              <Badge variant="outline" className="text-[10px] bg-gray-50 text-gray-600">
                                Weight: {c.weight}
                              </Badge>
                            )}
                          </div>
                          {c.description && (
                            <p className="text-xs text-muted-foreground mt-2">{c.description}</p>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteCriterion(c.id)}
                          className="p-1.5 rounded hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-red-500" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Bidders Tab */}
          {activeTab === "bidders" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <h2 className="text-sm font-semibold">Bidders</h2>
                    <p className="text-xs text-muted-foreground">Companies that have submitted documents for this tender.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] bg-gray-50">
                    <AlertTriangle className="h-3 w-3 mr-1" /> Evaluate Pending
                  </Badge>
                  <Link href={`/tenders/${tenderId}/bidders/new`}>
                    <Button size="sm" className="bg-primary hover:bg-primary/90 gap-1">
                      <Plus className="h-3.5 w-3.5" /> Add Bidder
                    </Button>
                  </Link>
                </div>
              </div>

              {biddersLoading ? (
                <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
              ) : !bidders?.length ? (
                <div className="rounded-xl border border-border p-8 text-center text-muted-foreground text-sm">No bidders yet.</div>
              ) : (
                <div className="rounded-xl border border-border bg-white overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-gray-50/50">
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Company Name</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Contact</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Score</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bidders.map((b) => (
                        <tr key={b.id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
                          <td className="px-4 py-3">
                            <Link href={`/bidders/${b.id}`}>
                              <span className="text-sm font-medium text-foreground hover:text-primary cursor-pointer">{b.name}</span>
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{b.email || b.company || "N/A"}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`text-[10px] capitalize ${b.status === "approved" ? "bg-emerald-50 text-emerald-700" : b.status === "rejected" ? "bg-red-50 text-red-700" : b.status === "under_review" ? "bg-orange-50 text-orange-700" : "bg-gray-50 text-gray-600"}`}>
                              {b.status.replace("_", " ")}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">N/A</td>
                          <td className="px-4 py-3">
                            <Link href={`/bidders/${b.id}`}>
                              <span className="text-xs text-primary font-medium cursor-pointer hover:underline">View Details</span>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar - Tender Info */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-white p-5">
            <h3 className="text-sm font-semibold mb-4">Tender Info</h3>
            <div className="space-y-3">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Created</p>
                <p className="text-xs text-foreground">{new Date(tender.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Description</p>
                <p className="text-xs text-foreground leading-relaxed">{tender.description || "Construction, upgradation and maintenance of rural roads connecting habitations with population above 500 under PMGSY Phase-III in Bidar, Kalaburagi and Yadgir districts."}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <p className="text-2xl font-bold text-foreground">{criteria?.length ?? 0}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Rules</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{bidders?.length ?? 0}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Bidders</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
