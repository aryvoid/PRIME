import { useState } from 'react'
import { PageHeader, Segmented } from '../components/ui'
import { TodayWorkout } from '../features/fitness/TodayWorkout'
import { PlanTab } from '../features/fitness/PlanEditor'
import { GroomingTab } from '../features/fitness/Grooming'
import { WorkoutHistory } from '../features/fitness/WorkoutHistory'

type Tab = 'today' | 'plan' | 'grooming' | 'history'

export function NagiPage() {
  const [tab, setTab] = useState<Tab>('today')
  return (
    <div>
      <PageHeader title="Nagi" subtitle="Physical development — steady, safe, beginner-friendly" />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'plan', label: 'Plan' },
          { value: 'grooming', label: 'Grooming' },
          { value: 'history', label: 'History' },
        ]}
      />
      <div className="mt-4">
        {tab === 'today' && <TodayWorkout />}
        {tab === 'plan' && <PlanTab />}
        {tab === 'grooming' && <GroomingTab />}
        {tab === 'history' && <WorkoutHistory />}
      </div>
    </div>
  )
}
