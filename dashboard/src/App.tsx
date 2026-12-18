import { lazy, Suspense, type ReactNode } from "react"
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router-dom"
import { AppLayout } from "@/components/AppLayout"
import { RouteMeta } from "@/components/RouteMeta"
import { FullScreenLoader } from "@/components/states"
import { ToastProvider } from "@/components/Toast"
import { KnowledgeWatcher } from "@/features/agent/knowledge/KnowledgeWatcher"
import { AccountProvider } from "@/features/auth/AccountProvider"
import { AuthProvider, useSession } from "@/features/auth/AuthProvider"
import { RequireAuth } from "@/features/auth/guards"
import { LoginPage } from "@/features/auth/LoginPage"
import { SignupPage } from "@/features/auth/SignupPage"
// Hidden for the AI closer redesign: inbound website chat is not part of the closer. Kept in the codebase, not routed.
// import { InboxPage } from "@/features/inbox/InboxPage"
import { OnboardingPage } from "@/features/onboarding/OnboardingPage"

const OverviewPage = lazy(() => import("@/features/overview/OverviewPage").then((m) => ({ default: m.OverviewPage })))
const AgentPage = lazy(() => import("@/features/agent/AgentPage").then((m) => ({ default: m.AgentPage })))
const HomePage = lazy(() => import("@/features/home/HomePage").then((m) => ({ default: m.HomePage })))
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage").then((m) => ({ default: m.SettingsPage })))

const page = (element: ReactNode) => <Suspense fallback={<FullScreenLoader />}>{element}</Suspense>

/** Signed-out visitors see the public home page; signed-in users go straight to their dashboard. */
function Root() {
  return useSession() ? <Navigate to="/overview" replace /> : page(<HomePage />)
}

const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <RouteMeta />
        <Outlet />
      </AuthProvider>
    ),
    children: [
      { path: "/", element: <Root /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/signup", element: <SignupPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "/onboarding", element: <OnboardingPage /> },
          {
            element: (
              <AccountProvider>
                <ToastProvider>
                  <KnowledgeWatcher />
                  <AppLayout />
                </ToastProvider>
              </AccountProvider>
            ),
            children: [
              { path: "/overview", element: page(<OverviewPage />) },
              // Hidden for the AI closer redesign: inbound website chat is not part of the closer.
              // { path: "/inbox/:threadId?", element: <InboxPage /> },
              { path: "/agent/:tab?", element: page(<AgentPage />) },
              { path: "/settings/:section?", element: page(<SettingsPage />) },
            ],
          },
        ],
      },
      { path: "*", element: <Navigate to="/overview" replace /> },
    ],
  },
])

export function App() {
  return <RouterProvider router={router} />
}
