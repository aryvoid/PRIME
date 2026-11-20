import { useState } from 'react'
import { PageHeader, Segmented } from '../components/ui'
import { DailyExercise } from '../features/learning/DailyExercise'
import { WeeklyGoals } from '../features/learning/WeeklyGoals'
import { RecallSection } from '../features/learning/Recall'
import { LearnProtocol, LearningHistory } from '../features/learning/LearnProtocol'
import { ReadingTab } from '../features/learning/Reading'
import { NotesTab } from '../features/learning/Notes'

type Tab = 'today' | 'learn' | 'reading' | 'notes'

export function KiyotakaPage() {
  const [tab, setTab] = useState<Tab>('today')
  return (
    <div>
      <PageHeader title="Kiyotaka" subtitle="Mental development — think clearly, remember more, decide well" />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'learn', label: 'Learn' },
          { value: 'reading', label: 'Reading' },
          { value: 'notes', label: 'Notes' },
        ]}
      />
      <div className="mt-4 space-y-6">
        {tab === 'today' && (
          <>
            <DailyExercise />
            <RecallSection />
            <WeeklyGoals />
          </>
        )}
        {tab === 'learn' && (
          <>
            <LearnProtocol />
            <LearningHistory />
          </>
        )}
        {tab === 'reading' && <ReadingTab />}
        {tab === 'notes' && <NotesTab />}
      </div>
    </div>
  )
}
