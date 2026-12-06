import type { ReactNode } from "react"
import { SessionGuard } from "@/context/user-context"

export default function CitizenLayout({ children }: { children: ReactNode }) {
  return <SessionGuard role="citizen">{children}</SessionGuard>
}
