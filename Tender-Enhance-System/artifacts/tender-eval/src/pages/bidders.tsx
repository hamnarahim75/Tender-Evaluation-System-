import { Link } from "wouter";
import { useListBidders } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { ChevronRight, Search } from "lucide-react";
import { useState } from "react";

const statusColors: Record<string, string> = {
  pending: "bg-gray-100 text-gray-600",
  under_review: "bg-orange-50 text-orange-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  needs_review: "bg-orange-50 text-orange-700",
};

export default function BiddersPage() {
  const { data, isLoading } = useListBidders();
  const [search, setSearch] = useState("");

  const filtered = data?.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    (b.company ?? "").toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="bidders-page">
      <div>
        <h1 className="text-xl font-bold">All Bidders</h1>
        <p className="text-sm text-muted-foreground">All registered bidders across tenders</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-9 h-9"
          placeholder="Search bidders..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : !filtered.length ? (
        <Card className="border-border"><CardContent className="py-16 text-center text-muted-foreground">
          {search ? "No bidders match your search." : "No bidders yet."}
        </CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((b) => (
            <Link key={b.id} href={`/bidders/${b.id}`}>
              <Card className="border-border cursor-pointer hover:shadow-sm transition-shadow">
                <CardContent className="p-5 flex items-center justify-between">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{b.name}</span>
                      {b.company && <span className="text-xs text-muted-foreground">— {b.company}</span>}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>Tender #{b.tenderId}</span>
                      <span>{b.documentsCount} document{b.documentsCount !== 1 ? "s" : ""}</span>
                      <span>{new Date(b.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-[10px] capitalize ${statusColors[b.status] ?? ""}`}>
                      {b.status.replace("_", " ")}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
