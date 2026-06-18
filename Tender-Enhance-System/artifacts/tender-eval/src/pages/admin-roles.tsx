import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Trash2, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const defaultPermissions = [
  { id: "tender_create", label: "Tender Create" },
  { id: "tender_edit", label: "Tender Edit" },
  { id: "tender_delete", label: "Tender Delete" },
  { id: "bidder_evaluate", label: "Bidder Evaluation" },
  { id: "report_generate", label: "Report Generation" },
  { id: "analytics_access", label: "Analytics Access" },
  { id: "user_management", label: "User Management" },
  { id: "system_config", label: "System Configuration" },
];

interface Role {
  id: string;
  name: string;
  permissions: string[];
  userCount: number;
}

const initialRoles: Role[] = [
  { id: "admin", name: "Admin", permissions: defaultPermissions.map(p => p.id), userCount: 1 },
  { id: "reviewer", name: "Reviewer", permissions: ["bidder_evaluate", "report_generate", "analytics_access"], userCount: 2 },
  { id: "viewer", name: "Viewer", permissions: ["analytics_access", "report_generate"], userCount: 1 },
  { id: "tender_manager", name: "Tender Manager", permissions: ["tender_create", "tender_edit", "tender_delete", "bidder_evaluate"], userCount: 0 },
  { id: "procurement_officer", name: "Procurement Officer", permissions: ["tender_create", "tender_edit", "bidder_evaluate", "report_generate"], userCount: 0 },
];

export default function AdminRolesPage() {
  const { toast } = useToast();
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formName, setFormName] = useState("");
  const [formPermissions, setFormPermissions] = useState<string[]>([]);

  const handleEdit = (role: Role) => {
    setEditingRole(role);
    setFormName(role.name);
    setFormPermissions(role.permissions);
    setDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingRole(null);
    setFormName("");
    setFormPermissions([]);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (editingRole) {
      setRoles(roles.map(r => r.id === editingRole.id ? { ...r, name: formName, permissions: formPermissions } : r));
      toast({ title: "Role updated" });
    } else {
      const newRole: Role = { id: `role_${Date.now()}`, name: formName, permissions: formPermissions, userCount: 0 };
      setRoles([...roles, newRole]);
      toast({ title: "Role created" });
    }
    setDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this role?")) {
      setRoles(roles.filter(r => r.id !== id));
      toast({ title: "Role deleted" });
    }
  };

  const togglePermission = (id: string) => {
    setFormPermissions(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Role Management</h1>
          <p className="text-sm text-muted-foreground">Create and manage roles with permissions</p>
        </div>
        <Button onClick={handleAdd} className="gap-2">
          <Plus className="h-4 w-4" /> Create Role
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <Card key={role.id} className="border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                  </div>
                  <h3 className="text-sm font-semibold">{role.name}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => handleEdit(role)} className="p-1.5 rounded-md hover:bg-accent transition-colors">
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                  <button onClick={() => handleDelete(role.id)} className="p-1.5 rounded-md hover:bg-red-50 transition-colors">
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{role.userCount} user(s) assigned</p>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.map((perm) => (
                  <Badge key={perm} variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/10">
                    {defaultPermissions.find(p => p.id === perm)?.label ?? perm}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRole ? "Edit Role" : "Create Role"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label>Role Name</Label>
              <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="e.g., Evaluator" />
            </div>
            <div>
              <Label className="mb-2 block">Permissions</Label>
              <div className="space-y-2">
                {defaultPermissions.map((perm) => (
                  <div key={perm.id} className="flex items-center gap-2">
                    <Checkbox
                      checked={formPermissions.includes(perm.id)}
                      onCheckedChange={() => togglePermission(perm.id)}
                    />
                    <span className="text-sm">{perm.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <Button onClick={handleSave} className="w-full">
              {editingRole ? "Update Role" : "Create Role"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
