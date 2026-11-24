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

/** Opening sequence built around the app-icon artwork: a slash cuts the frame, the two halves snap together,
 *  PRIME rises, then a diagonal wipe reveals the app. Plays once per session; tap to skip. */
export function Intro() {
  const [show, setShow] = useState(shouldPlay)

  useEffect(() => {
    if (!show) return
    const t = window.setTimeout(() => setShow(false), 2500)
    return () => window.clearTimeout(t)
  }, [show])

  if (!show) return null
  return (
    <div className="intro" onClick={() => setShow(false)} aria-hidden="true">
      <div className="intro-layer intro-red" />
      <div className="intro-layer intro-void">
        <div className="intro-zoom">
          <div className="intro-art intro-art-a" />
          <div className="intro-art intro-art-b" />
          <div className="intro-shade" />
          <div className="intro-scan" />
          <svg className="intro-seam" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="-2" y1="62.5" x2="102" y2="37.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="intro-kanji" lang="ja">
          凪
        </div>
        <div className="intro-text">
          <div className="intro-word">
            {'PRIME'.split('').map((c, i) => (
              <span key={i}>
                <i style={{ animationDelay: `${0.55 + i * 0.07}s` }}>{c}</i>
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
  )
}
