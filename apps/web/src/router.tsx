import type { QueryClient } from '@tanstack/react-query';
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  isRedirect,
  Outlet,
  redirect,
} from '@tanstack/react-router';
import { meQuery } from '@/features/auth/auth';
import { LoginPage } from '@/features/auth/LoginPage';
import { CategoryPage } from '@/features/category/CategoryPage';
import { ConsultationPage } from '@/features/consultation/ConsultationPage';
import { ApprovedPage } from '@/features/correspondence/ApprovedPage';
import { ArchivePage } from '@/features/correspondence/ArchivePage';
import { CorrespondencePage } from '@/features/correspondence/CorrespondencePage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { DefRequestPage } from '@/features/def-request/DefRequestPage';
import { AppShell } from '@/features/layout/AppShell';
import { UserPage } from '@/features/user/UserPage';

interface RouterContext {
  queryClient: QueryClient;
}

const rootRoute = createRootRouteWithContext<RouterContext>()({ component: Outlet });

/** The signed-in user, or null when there is no valid session. */
async function currentUserOrNull(queryClient: QueryClient) {
  try {
    return await queryClient.ensureQueryData(meQuery);
  } catch {
    return null;
  }
}

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: async ({ context }) => {
    if (await currentUserOrNull(context.queryClient)) throw redirect({ to: '/' });
  },
  component: LoginPage,
});

/** Every page except login lives under this route, which requires a session. */
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: async ({ context }) => {
    const user = await currentUserOrNull(context.queryClient);
    if (!user) throw redirect({ to: '/login' });
    return { user };
  },
  component: AppShell,
});

const page = <P extends string>(path: P, component: () => React.JSX.Element) =>
  createRoute({ getParentRoute: () => appRoute, path, component });

const indexRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/correspondences' });
  },
});

/** Only administrators may open the users page; the server enforces this too. */
const usersRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/users',
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'admin') throw redirect({ to: '/' });
  },
  component: UserPage,
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  appRoute.addChildren([
    indexRoute,
    page('/dashboard', DashboardPage),
    page('/correspondences', CorrespondencePage),
    page('/categories', CategoryPage),
    page('/approved', ApprovedPage),
    page('/consultations', ConsultationPage),
    page('/def-requests', DefRequestPage),
    page('/archive', ArchivePage),
    usersRoute,
  ]),
]);

export function createAppRouter(queryClient: QueryClient) {
  return createRouter({ routeTree, context: { queryClient } });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}

export { isRedirect };
