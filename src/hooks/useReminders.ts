import { useEffect } from 'react'
import { useStore } from '../lib/store'
import { nowTime, todayStr } from '../lib/date'

async function notify(title: string, body: string, tag: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' })
    else new Notification(title, { body, tag, icon: '/icons/icon-192.png' })
  } catch {
    /* notifications are best-effort */
  }
}

/**
 * In-app reminders. LIMITATION: these fire only while PRIME is open (or still alive in the
 * background). There is no push server, so a closed app cannot wake itself up.
 */
export function useReminders() {
  const { data } = useStore()
  const { notifyTasks, notifyReflection, reflectionTime } = data.settings

  useEffect(() => {
    if (!notifyTasks && !notifyReflection) return
    const fired = new Set<string>()
    const tick = () => {
      const today = todayStr()
      const now = nowTime()
      if (notifyTasks) {
        data.tasks.forEach((t) => {
          const key = `t-${t.id}-${t.date}-${t.time}`
          if (!t.done && t.date === today && t.time && t.time <= now && !fired.has(key)) {
            // Only fire within 2 minutes of the due time so reopening the app doesn't spam.
            const [h, m] = t.time.split(':').map(Number)
            const [nh, nm] = now.split(':').map(Number)
            if (nh * 60 + nm - (h * 60 + m) <= 2) void notify('Task due', t.title, key)
            fired.add(key)
          }
        })
      }
      if (notifyReflection) {
        const key = `r-${today}`
        const [h, m] = reflectionTime.split(':').map(Number)
        const [nh, nm] = now.split(':').map(Number)
        const diff = nh * 60 + nm - (h * 60 + m)
        if (!data.reflections[today] && diff >= 0 && diff <= 2 && !fired.has(key)) {
          void notify('Daily reflection', 'Take two minutes to reflect on today.', key)
          fired.add(key)
        }
      }
    }
    tick()
    const id = window.setInterval(tick, 30_000)
    return () => window.clearInterval(id)
  }, [data.tasks, data.reflections, notifyTasks, notifyReflection, reflectionTime])
}
