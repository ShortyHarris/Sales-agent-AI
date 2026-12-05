import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useSession } from "./AuthProvider"

export function returnPath(state: unknown) {
  if (state && typeof state === "object" && "from" in state && typeof state.from === "string") return state.from
  return "/overview"
}

export function RequireAuth() {
  const session = useSession()
  const location = useLocation()
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
