import { Page } from "@/components/Page"
import { ConversationsChart } from "./ConversationsChart"
import { KpiCards } from "./KpiCards"
import { LeadsToFollowUp } from "./LeadsToFollowUp"
import { SpendBar } from "./SpendBar"
import { UnansweredQuestions } from "./UnansweredQuestions"

export function OverviewPage() {
  return (
    <Page title="Overview">
      <KpiCards />
      <ConversationsChart />
      <div className="grid gap-4 lg:grid-cols-2">
        <LeadsToFollowUp />
        <UnansweredQuestions />
      </div>
      <SpendBar />
    </Page>
  )
}
