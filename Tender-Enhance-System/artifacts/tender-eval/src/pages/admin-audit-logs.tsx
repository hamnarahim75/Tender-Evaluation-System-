import { useState } from "react";
import { useListAuditLogs } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Shield, UserPlus, Edit, Trash2, FileText, KeyRound, Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const actionIcons: Record<string, React.ElementType> = {
  "User Login": KeyRound,
  "User Created": UserPlus,
  "User Updated": Edit,
  "User Deleted": Trash2,
  "Tender Created": FileText,
  "Tender Updated": Edit,
  "Tender Deleted": Trash2,
  "Password Reset": KeyRound,
  "Evaluation": Shield,
  "Report Generated": FileText,
  "Settings Changed": Settings,
};

export default function AdminAuditLogsPage() {
  const { data: logs, isLoading } = useListAuditLogs();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  const filtered = logs?.filter((log) => {
    const matchesSearch = (log.userEmail ?? "").toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      (log.details ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === "all" || log.entityType === filterType;
    return matchesSearch && matchesType;
  }) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Audit Logs</h1>
        <p className="text-sm text-muted-foreground">Complete activity log for all system events</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search audit logs..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Entities</SelectItem>
            <SelectItem value="user">User</SelectItem>
            <SelectItem value="tender">Tender</SelectItem>
            <SelectItem value="bidder">Bidder</SelectItem>
            <SelectItem value="evaluation">Evaluation</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Action</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">User</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Entity</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Details</th>
                    <th className="text-left px-4 py-3 font-medium text-xs text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((log) => {
                    const Icon = actionIcons[log.action] ?? Shield;
                    return (
                      <tr key={log.id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <Icon className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <span className="text-sm font-medium">{log.action}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{log.userEmail}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {log.entityType}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{log.details || "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
