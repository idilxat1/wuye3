import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createRoute,
  createRouter,
  redirect,
  createRootRouteWithContext
} from "@tanstack/react-router";
import { Toaster } from "react-hot-toast";
import "./styles/toast.css";
import { useAuthStore, type AuthStore } from "./stores/auth";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import CompaniesPage from "./pages/CompaniesPage";
import UsersPage from "./pages/UsersPage";
import CommunitiesPage from "./pages/CommunitiesPage";
import RectificationsPage from "./pages/RectificationsPage";
import ElectricityPage from "./pages/ElectricityPage";
import FeesPage from "./pages/FeesPage";
import OperationLogsPage from "./pages/OperationLogsPage";
import MaintenancePage from "./pages/MaintenancePage";
import SystemSettingsPage from "./pages/SystemSettingsPage";
import Shell from "./components/Shell";

const queryClient = new QueryClient();

const rootRoute = createRootRouteWithContext<{ auth: AuthStore | undefined }>()({
  component: () => (
    <div className="min-h-screen bg-slate-950 text-white">
      <Outlet />
      <Toaster
        position="top-center"
        gutter={18}
        toastOptions={{
          duration: 4000,
          style: {
            background: "transparent",
            boxShadow: "none",
            padding: 0
          }
        }}
      />
    </div>
  )
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: (search: { redirect?: string } = {}) => search,
  beforeLoad: () => {
    const auth = useAuthStore.getState();
    if (auth.user) {
      throw redirect({ to: "/" });
    }
  },
  component: LoginPage
});

const protectedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "protected",
  beforeLoad: ({ location }) => {
    const auth = useAuthStore.getState();
    if (!auth.user) {
      throw redirect({
        to: "/login",
        search: { redirect: location.href }
      });
    }
  },
  component: Shell
});

const dashboardRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/",
  component: DashboardPage
});

const companiesRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/companies",
  component: CompaniesPage
});

const usersRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/users",
  component: UsersPage
});

const communitiesRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/communities",
  component: CommunitiesPage
});

const rectificationsRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/rectifications",
  component: RectificationsPage
});

const electricityRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/electricity",
  component: ElectricityPage
});

const feesRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/fees",
  component: FeesPage
});

const logsRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/logs",
  component: OperationLogsPage
});

const maintenanceRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/maintenance",
  component: MaintenancePage
});

const systemSettingsRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/system-settings",
  component: SystemSettingsPage
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  protectedRoute.addChildren([
    dashboardRoute,
    companiesRoute,
    usersRoute,
    communitiesRoute,
    rectificationsRoute,
    electricityRoute,
    feesRoute,
    logsRoute,
    maintenanceRoute,
    systemSettingsRoute
  ])
]);

const router = createRouter({
  routeTree,
  context: { auth: undefined }
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
