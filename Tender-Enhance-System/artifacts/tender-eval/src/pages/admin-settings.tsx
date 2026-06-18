import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Settings, Sliders, Bell, Shield, FileText } from "lucide-react";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("evaluation");

  const [evalThreshold, setEvalThreshold] = useState("75");
  const [ocrEnabled, setOcrEnabled] = useState(true);
  const [autoNotify, setAutoNotify] = useState(true);
  const [requireApproval, setRequireApproval] = useState(false);
  const [reportTemplate, setReportTemplate] = useState("standard");

  const handleSave = () => {
    toast({ title: "Settings saved", description: "System preferences updated successfully" });
  };

  const tabs = [
    { id: "evaluation", label: "Evaluation", icon: Sliders },
    { id: "ocr", label: "OCR", icon: FileText },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">System Settings</h1>
        <p className="text-sm text-muted-foreground">Configure evaluation thresholds, OCR, and system preferences</p>
      </div>

      <div className="flex items-center gap-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors
              ${activeTab === tab.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}
            `}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <Card className="border shadow-sm">
        <CardContent className="p-5">
          {activeTab === "evaluation" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">Evaluation Thresholds</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Minimum Eligibility Score (%)</Label>
                  <Input type="number" value={evalThreshold} onChange={e => setEvalThreshold(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Report Template</Label>
                  <Select value={reportTemplate} onValueChange={setReportTemplate}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">Standard</SelectItem>
                      <SelectItem value="detailed">Detailed</SelectItem>
                      <SelectItem value="compact">Compact</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <Switch checked={requireApproval} onCheckedChange={setRequireApproval} />
                <div>
                  <p className="text-sm font-medium">Require Manual Approval</p>
                  <p className="text-xs text-muted-foreground">All evaluations must be manually approved</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "ocr" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">OCR Configuration</h3>
              <div className="flex items-center gap-3">
                <Switch checked={ocrEnabled} onCheckedChange={setOcrEnabled} />
                <div>
                  <p className="text-sm font-medium">Enable OCR Processing</p>
                  <p className="text-xs text-muted-foreground">Automatically process uploaded documents</p>
                </div>
              </div>
              <div>
                <Label>Minimum Confidence Threshold (%)</Label>
                <Input type="number" defaultValue="85" className="mt-1 max-w-xs" />
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">Notification Preferences</h3>
              <div className="flex items-center gap-3">
                <Switch checked={autoNotify} onCheckedChange={setAutoNotify} />
                <div>
                  <p className="text-sm font-medium">Auto Notifications</p>
                  <p className="text-xs text-muted-foreground">Send notifications on evaluation completion</p>
                </div>
              </div>
              <div>
                <Label>Notification Email</Label>
                <Input type="email" defaultValue="admin@k-tendereval.gov.in" className="mt-1 max-w-sm" />
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">Security Settings</h3>
              <div>
                <Label>Session Timeout (minutes)</Label>
                <Input type="number" defaultValue="60" className="mt-1 max-w-xs" />
              </div>
              <div>
                <Label>Max Login Attempts</Label>
                <Input type="number" defaultValue="5" className="mt-1 max-w-xs" />
              </div>
              <div className="flex items-center gap-3">
                <Switch defaultChecked />
                <div>
                  <p className="text-sm font-medium">IP Logging</p>
                  <p className="text-xs text-muted-foreground">Log IP addresses for all admin actions</p>
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-border mt-4">
            <Button onClick={handleSave} className="gap-2">
              <Settings className="h-4 w-4" /> Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
