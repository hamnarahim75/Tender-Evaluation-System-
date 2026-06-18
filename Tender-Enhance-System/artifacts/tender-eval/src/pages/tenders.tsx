import { useState } from "react";
import { Link } from "wouter";
import { useListTenders, useDeleteTender, getListTendersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, ChevronRight, Trash2 } from "lucide-react";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-600 border-gray-200",
  open: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-red-50 text-red-700 border-red-200",
  awarded: "bg-primary/10 text-primary border-primary/20",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function TendersPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { data, isLoading } = useListTenders();
  const queryClient = useQueryClient();
  const deleteTender = useDeleteTender();
  const { toast } = useToast();

  const filtered = data?.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.id?.toString().includes(search));
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) ?? [];

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    deleteTender.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTendersQueryKey() });
        toast({ title: "Tender deleted" });
      },
    });
  };

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="tenders-page">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold">Tenders</h1>
          <p className="text-sm text-muted-foreground">Manage procurement documents and criteria.</p>
        </div>
        <Link href="/tenders/new">
          <Button className="bg-primary hover:bg-primary/90 gap-1.5">
            <Plus className="h-4 w-4" /> Create Tender
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 h-9"
            placeholder="Search title or ref..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="h-9 px-3 text-sm rounded-md border border-border bg-white text-foreground outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : (
        <div className="rounded-xl border border-border bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-gray-50/50">
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Reference</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Department</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Date Added</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      {search ? "No tenders match your search." : "No tenders yet."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((tender) => (
                    <tr key={tender.id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        GOK/XXX/{tender.id}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/tenders/${tender.id}`}>
                          <span className="text-sm font-medium text-foreground hover:text-primary cursor-pointer">{tender.title}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        Public Works Department
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={`text-[10px] capitalize ${statusColors[tender.status] ?? "bg-gray-50 text-gray-600"}`}>
                          {tender.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {new Date(tender.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/tenders/${tender.id}`}>
                            <span className="text-xs text-primary font-medium cursor-pointer hover:underline">View</span>
                          </Link>
                          <button
                            onClick={(e) => handleDelete(tender.id, e)}
                            className="p-1 rounded hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-red-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
