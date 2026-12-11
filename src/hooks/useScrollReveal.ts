import { useEffect } from 'react'

/**
 * Fades `.reveal` elements up into place the first time they scroll into
 * view (adds `.is-in`). Watches for elements added later – pages render data
 * as it loads. Without IntersectionObserver everything is shown at once.
 */
export function useScrollReveal() {
  useEffect(() => {
    const showAll = () => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-in'))
    if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') {
      showAll()
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('is-in')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    const scan = (root: ParentNode) => {
      root.querySelectorAll('.reveal:not(.is-in)').forEach((el) => io.observe(el))
    }
    scan(document)
    const mo = new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach((n) => n instanceof Element && (n.matches('.reveal') ? io.observe(n) : scan(n)))
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [])
}
