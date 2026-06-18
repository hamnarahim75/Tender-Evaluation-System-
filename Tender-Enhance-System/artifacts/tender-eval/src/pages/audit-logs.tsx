import { useState } from "react";
import { useListAuditLogs, getListAuditLogsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Users, File, CheckCircle, BarChart2, User } from "lucide-react";

const entityIcons: Record<string, React.ElementType> = {
  tender: FileText,
  bidder: Users,
  document: File,
  evaluation: CheckCircle,
  report: BarChart2,
  user: User,
};

const entityColors: Record<string, string> = {
  tender: "bg-primary/10 text-primary",
  bidder: "bg-blue-50 text-blue-700",
  document: "bg-gray-100 text-gray-600",
  evaluation: "bg-emerald-50 text-emerald-700",
  report: "bg-purple-50 text-purple-700",
  user: "bg-orange-50 text-orange-700",
};

export default function AuditLogs() {
  const [entityFilter, setEntityFilter] = useState("all");
  const params = entityFilter === "all" ? {} : { entityType: entityFilter };
  const { data, isLoading } = useListAuditLogs(params, { query: { queryKey: getListAuditLogsQueryKey(params) } });

  return (
    <div className="flex flex-col gap-6 py-2" data-testid="audit-logs-page">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold">Audit Trail</h1>
          <p className="text-sm text-muted-foreground">Complete activity log for all system events</p>
        </div>
        <Select value={entityFilter} onValueChange={setEntityFilter}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue placeholder="Filter by entity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Entities</SelectItem>
            <SelectItem value="tender">Tenders</SelectItem>
            <SelectItem value="bidder">Bidders</SelectItem>
            <SelectItem value="document">Documents</SelectItem>
            <SelectItem value="evaluation">Evaluations</SelectItem>
            <SelectItem value="report">Reports</SelectItem>
            <SelectItem value="user">Users</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-border">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : !data?.length ? (
            <div className="py-16 text-center text-muted-foreground text-sm">No audit logs yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {data.map((log) => {
                const Icon = entityIcons[log.entityType] ?? File;
                return (
                  <div key={log.id} className="flex items-center gap-4 px-4 py-3 hover:bg-accent/20 transition-colors">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${entityColors[log.entityType] ?? "bg-gray-100 text-gray-600"}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{log.action}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="outline" className="text-[10px] capitalize py-0">{log.entityType}</Badge>
                        {log.details && <span className="text-xs text-muted-foreground truncate">{log.details}</span>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-muted-foreground">{log.userEmail ?? "system"}</p>
                      <p className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
