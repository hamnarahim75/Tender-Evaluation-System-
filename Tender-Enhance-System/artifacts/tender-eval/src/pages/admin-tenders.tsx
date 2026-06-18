import { useState } from "react";
import { useListTenders, useDeleteTender, getListTendersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Search, Trash2, Eye, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function AdminTendersPage() {
  const { data: tenders, isLoading } = useListTenders();
  const deleteTender = useDeleteTender();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const filtered = tenders?.filter(t =>
    t.title.toLowerCase().includes(search.toLowerCase()) ||
    t.id.toString().includes(search)
  ) ?? [];

  const handleDelete = (id: number) => {
    if (confirm("Delete this tender?")) {
      deleteTender.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTendersQueryKey() });
          toast({ title: "Tender deleted" });
        },
      });
    }
  };

  const statusColors: Record<string, string> = {
    draft: "bg-gray-100 text-gray-600",
    open: "bg-emerald-50 text-emerald-700",
    closed: "bg-red-50 text-red-700",
    awarded: "bg-primary/10 text-primary",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Tender Management</h1>
        <p className="text-sm text-muted-foreground">Oversee all procurement tenders in the system</p>
      </div>
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search tenders..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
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
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">ID</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Title</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Created</th>
                    <th className="text-right px-4 py-3 font-medium text-xs text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((tender) => (
                    <tr key={tender.id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground">#{tender.id}</td>
                      <td className="px-4 py-3">
                        <Link href={`/tenders/${tender.id}`}>
                          <span className="font-medium hover:text-primary cursor-pointer">{tender.title}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={`text-[10px] capitalize ${statusColors[tender.status] ?? ""}`}>
                          {tender.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(tender.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/tenders/${tender.id}`}>
                            <button className="p-1.5 rounded-md hover:bg-accent transition-colors">
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            </button>
                          </Link>
                          <button onClick={() => handleDelete(tender.id)} className="p-1.5 rounded-md hover:bg-red-50 transition-colors">
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </button>
                        </div>
                      </td>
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
