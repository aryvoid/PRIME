import { useEffect, useState } from 'react'

export type Route =
  | 'home'
  | 'tasks'
  | 'nagi'
  | 'kiyotaka'
  | 'ego'
  | 'study'
  | 'calendar'
  | 'progress'
  | 'reflect'
  | 'byte'
  | 'settings'

const ROUTES: Route[] = ['home', 'tasks', 'nagi', 'kiyotaka', 'ego', 'study', 'calendar', 'progress', 'reflect', 'byte', 'settings']

function read(): Route {
  const h = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  return (ROUTES as string[]).includes(h) ? (h as Route) : 'home'
}

export function navigate(r: Route) {
  window.location.hash = `/${r}`
}

export function useRoute(): Route {
  const [r, setR] = useState<Route>(read)
  useEffect(() => {
    const on = () => {
      setR(read())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}
