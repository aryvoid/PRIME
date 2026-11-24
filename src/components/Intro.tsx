import { useEffect, useState } from 'react'

const KEY = 'prime-intro-seen'

function shouldPlay(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    if (sessionStorage.getItem(KEY)) return false
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked: just play it */
  }
  return true
}

/** One orchestrated moment: slash cuts across, PRIME snaps in, a diagonal wipe reveals the app. Plays once per session; tap to skip. */
export function Intro() {
  const [show, setShow] = useState(shouldPlay)

  useEffect(() => {
    if (!show) return
    const t = window.setTimeout(() => setShow(false), 2150)
    return () => window.clearTimeout(t)
  }, [show])

  if (!show) return null
  return (
    <div className="intro" onClick={() => setShow(false)} aria-hidden="true">
      <div className="intro-layer intro-red" />
      <div className="intro-layer intro-void" />
      <div className="intro-stage">
        <div className="intro-kanji" lang="ja">
          凪
        </div>
        <div className="intro-word">
          {'PRIME'.split('').map((c, i) => (
            <span key={i}>
              <i style={{ animationDelay: `${0.3 + i * 0.07}s` }}>{c}</i>
            </span>
          ))}
          <div className="intro-slash" />
        </div>
        <div className="intro-sub">NAGI × KIYOTAKA</div>
      </div>
    </div>
  )
}
