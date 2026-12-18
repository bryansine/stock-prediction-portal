import { useEffect, useState } from 'react'

const formatAge = (updatedAt, now) => {
  if (!updatedAt) return 'Not synced yet'
  const diffSec = Math.max(Math.floor((now - updatedAt) / 1000), 0)
  if (diffSec < 5) return 'Updated just now'
  if (diffSec < 60) return `Updated ${diffSec}s ago`
  const mins = Math.floor(diffSec / 60)
  if (mins < 60) return `Updated ${mins}m ago`
  const hrs = Math.floor(mins / 60)
  return `Updated ${hrs}h ago`
}

const FreshnessBadge = ({
  updatedAt,
  isFetching = false,
  disabled = false,
  cooldownSeconds = 0,
  onRefresh,
  label = 'Refresh',
}) => {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!updatedAt) return
    const interval = setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => clearInterval(interval)
  }, [updatedAt])

  const isBlocked = disabled || isFetching || cooldownSeconds > 0

  return (
    <div className="d-inline-flex align-items-center gap-2 flex-wrap">
      <span className="badge bg-light text-secondary border fw-normal py-2 px-2">
        {isFetching ? 'Syncing...' : formatAge(updatedAt, now)}
      </span>
      {onRefresh && (
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary fw-semibold"
          disabled={isBlocked}
          onClick={onRefresh}
        >
          {isFetching && (
            <span
              className="spinner-border spinner-border-sm me-1"
              role="status"
              aria-hidden="true"
            />
          )}
          {cooldownSeconds > 0 ? `Wait ${cooldownSeconds}s` : label}
        </button>
      )}
    </div>
  )
}

export default FreshnessBadge