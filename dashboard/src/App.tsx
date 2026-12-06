import { lazy, Suspense, type ReactNode } from "react"
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router-dom"
import { AppLayout } from "@/components/AppLayout"
import { FullScreenLoader } from "@/components/states"
import { ToastProvider } from "@/components/Toast"
import { KnowledgeWatcher } from "@/features/agent/knowledge/KnowledgeWatcher"
import { AccountProvider } from "@/features/auth/AccountProvider"
import { AuthProvider } from "@/features/auth/AuthProvider"
import { RequireAuth } from "@/features/auth/guards"
import { LoginPage } from "@/features/auth/LoginPage"
import { OnboardingPage } from "@/features/auth/OnboardingPage"
import { SignupPage } from "@/features/auth/SignupPage"
import { InboxPage } from "@/features/inbox/InboxPage"

const OverviewPage = lazy(() => import("@/features/overview/OverviewPage").then((m) => ({ default: m.OverviewPage })))
const AgentPage = lazy(() => import("@/features/agent/AgentPage").then((m) => ({ default: m.AgentPage })))
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage").then((m) => ({ default: m.SettingsPage })))

const page = (element: ReactNode) => <Suspense fallback={<FullScreenLoader />}>{element}</Suspense>

const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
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
              { path: "/inbox/:threadId?", element: <InboxPage /> },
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
