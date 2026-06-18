import { Switch, Route, Router as WouterRouter, useRoute } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminAuthProvider } from "@/context/admin-auth";
import { UserAuthProvider } from "@/context/user-auth";
import { AppLayout } from "@/components/layout/app-layout";
import { AdminLayout } from "@/components/layout/admin-layout";

// Normal user pages
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import SignIn from "@/pages/signin";
import SignUp from "@/pages/signup";
import Dashboard from "@/pages/dashboard";
import TendersPage from "@/pages/tenders";
import TenderDetail from "@/pages/tender-detail";
import CreateTender from "@/pages/create-tender";
import BiddersPage from "@/pages/bidders";
import BidderDetail from "@/pages/bidder-detail";
import AddBidder from "@/pages/add-bidder";
import EvaluationReport from "@/pages/evaluation-report";
import ReviewQueue from "@/pages/review";
import AuditLogs from "@/pages/audit-logs";
import Analytics from "@/pages/analytics";
import AdminPortal from "@/pages/admin";
import AdminUsers from "@/pages/admin-users";
import AdminReports from "@/pages/admin-reports";

// Admin pages
import AdminLoginPage from "@/pages/admin-login";
import AdminDashboardPage from "@/pages/admin-dashboard";
import AdminTendersPage from "@/pages/admin-tenders";
import AdminEvaluationsPage from "@/pages/admin-evaluations";
import AdminAnalyticsPage from "@/pages/admin-analytics";
import AdminOcrPage from "@/pages/admin-ocr";
import AdminAuditLogsPage from "@/pages/admin-audit-logs";
import AdminSettingsPage from "@/pages/admin-settings";
import AdminRolesPage from "@/pages/admin-roles";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function isAdminRoute(path: string): boolean {
  return path === "/admin/login" || path.startsWith("/admin/");
}

function Router() {
  return (
    <Switch>
      {/* Normal user routes */}
      <Route path="/" component={Home} />
      <Route path="/signin" component={SignIn} />
      <Route path="/signup" component={SignUp} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/tenders" component={TendersPage} />
      <Route path="/tenders/new" component={CreateTender} />
      <Route path="/tenders/:id" component={TenderDetail} />
      <Route path="/tenders/:id/bidders/new" component={AddBidder} />
      <Route path="/tenders/:id/report" component={EvaluationReport} />
      <Route path="/bidders" component={BiddersPage} />
      <Route path="/bidders/:id" component={BidderDetail} />
      <Route path="/review" component={ReviewQueue} />
      <Route path="/audit-logs" component={AuditLogs} />
      <Route path="/analytics" component={Analytics} />
      {/* Admin routes */}
      <Route path="/admin/login" component={AdminLoginPage} />
      <Route path="/admin/dashboard" component={AdminDashboardPage} />
      <Route path="/admin/tenders" component={AdminTendersPage} />
      <Route path="/admin/evaluations" component={AdminEvaluationsPage} />
      <Route path="/admin/reports" component={AdminReports} />
      <Route path="/admin/analytics" component={AdminAnalyticsPage} />
      <Route path="/admin/ocr" component={AdminOcrPage} />
      <Route path="/admin/audit-logs" component={AdminAuditLogsPage} />
      <Route path="/admin/settings" component={AdminSettingsPage} />
      <Route path="/admin/roles" component={AdminRolesPage} />

      <Route component={NotFound} />
    </Switch>
  );
}

// Wrapper that applies admin layout for admin routes
function RouteWrapper() {
  const [isAdminRouteMatch] = useRoute("/admin/*");
  const [isAdminLogin] = useRoute("/admin/login");

  if (isAdminLogin) {
    return <Router />;
  }

  if (isAdminRouteMatch) {
    return (
      <AdminLayout>
        <Router />
      </AdminLayout>
    );
  }

  return (
    <AppLayout>
      <Router />
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <UserAuthProvider>
          <AdminAuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <RouteWrapper />
            </WouterRouter>
          </AdminAuthProvider>
        </UserAuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
