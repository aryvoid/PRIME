import { useEffect, useState } from 'react'
import { randomLine } from '../lib/aura'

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

/** Opening sequence built around the app-icon artwork: a slash cuts the frame and the halves snap together,
 *  the eye ignites, the screen pulses twice, a cold line types in, PRIME rises, then a diagonal wipe reveals the app.
 *  Plays once per session; tap to skip. */
export function Intro() {
  const [show, setShow] = useState(shouldPlay)
  const [line] = useState(() => {
    try {
      const mine = localStorage.getItem('prime-ego-line')
      if (mine && mine.trim()) return mine.trim()
    } catch {
      /* ignore */
    }
    return randomLine()
  })

  useEffect(() => {
    if (!show) return
    const t = window.setTimeout(() => setShow(false), 3000)
    return () => window.clearTimeout(t)
  }, [show])

  if (!show) return null
  return (
    <div className="intro" onClick={() => setShow(false)} aria-hidden="true">
      <div className="intro-layer intro-red" />
      <div className="intro-layer intro-void">
        <div className="intro-shake">
          <div className="intro-zoom">
            <div className="intro-art intro-art-a">
              <div className="intro-box" />
            </div>
            <div className="intro-art intro-art-b">
              <div className="intro-box" />
            </div>
            <div className="intro-box">
              <div className="intro-eye" />
            </div>
            <div className="intro-shade" />
            <div className="intro-beat" />
            <div className="intro-scan" />
            <svg className="intro-seam" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1="-2" y1="62.5" x2="102" y2="37.5" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="intro-kanji" lang="ja">
            凪
          </div>
          <div className="intro-text">
            <div className="intro-line">{line}</div>
            <div className="intro-word">
              {'PRIME'.split('').map((c, i) => (
                <span key={i}>
                  <i style={{ animationDelay: `${0.8 + i * 0.07}s` }}>{c}</i>
                </span>
              ))}
            </div>
            <div className="intro-sub">
              <b />
              NAGI × KIYOTAKA
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
