import { useEffect, useRef } from 'react'

export default function InfiniteScroll({ hasMore, onLoadMore, label = "questions" }) {
  const bottom = useRef(null)

  // Observe the button at the end of the list instead of listening to every scroll.
  useEffect(() => {
    if (!hasMore || !bottom.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect()
        onLoadMore()
      }
    })
    observer.observe(bottom.current)
    return () => observer.disconnect()
  }, [hasMore, onLoadMore])

  return hasMore ? (
    <button ref={bottom} type="button" className="btn btn--secondary qm-load-more" onClick={onLoadMore}>
      Load more {label}
    </button>
  ) : <p role="status" className="qm-route-loading">All matching {label} loaded.</p>
}
