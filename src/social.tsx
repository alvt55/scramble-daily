import { useEffect, useState } from 'react'
import { supabase } from './utils/supabase'
import './social.css'

type TodaySolve = NonNullable<Awaited<ReturnType<typeof loadTodaySolves>>['data']>[number]

function formatTime(milliseconds: number) {
  return (milliseconds / 1000).toFixed(2)
}

// TODO: today currently includes yesterdays solves, maybe something to do with the timezone of server or date string
async function loadTodaySolves() {
  const today = new Date().toLocaleDateString('en-CA')

  return supabase
    .from('solves')
    .select('user_id, solve_time, scramble(scramble, puzzle_type, date)')
    .eq('scramble.date', today)
    .order('solve_time', { ascending: true })
}

function Social() {
  const [solves, setSolves] = useState<TodaySolve[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data, error } = await loadTodaySolves()

      if (cancelled) return

      if (error) {
        setErrorMessage('Couldn\'t load today\'s solves. Please try again later.')
      } else {
        setSolves(data ?? [])
      }

      setLoading(false)
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  const todayLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date())

  return (
    <main className="social-page">
      <header className="social-header">
        <div>
          <p className="social-eyebrow">DAILY SOLVE</p>
          <h1>Today's solves</h1>
          <p className="social-date">{todayLabel}</p>
        </div>
        {!loading && !errorMessage && (
          <p className="solve-count">
            <strong>{solves.length}</strong> {solves.length === 1 ? 'solve' : 'solves'}
          </p>
        )}
      </header>

      <section className="solve-feed" aria-label="Today's solves">
        {loading ? (
          <p className="feed-message" role="status">Loading today's solves...</p>
        ) : errorMessage ? (
          <p className="feed-message feed-error" role="alert">{errorMessage}</p>
        ) : solves.length === 0 ? (
          <p className="feed-message">No solves yet today. Be the first to post a time.</p>
        ) : (
          solves.map((solve, index) => (
            <article className="solve-card" key={`${solve.user_id}-${index}`}>
              <div className="solve-card-main">
                <div className="solver-mark" aria-hidden="true">{index + 1}</div>
                <div className="solve-details">
                  <p className="solver-name">Daily solver</p>
                  <p className="solve-scramble-label">
                    {solve.scramble?.puzzle_type ?? '3x3'} · Today's scramble
                  </p>
                </div>
                <p className="solve-time">
                  {formatTime(solve.solve_time)}<span>s</span>
                </p>
              </div>

              <div className="solve-scramble">
                <span className="detail-label">SCRAMBLE</span>
                <code>{solve.scramble?.scramble ?? 'Scramble unavailable'}</code>
              </div>

              <div className="solve-social-details">
                <div className="placeholder-item">
                  <span className="placeholder-icon" aria-hidden="true">▶</span>
                  <span>Video not added</span>
                </div>
                <div className="placeholder-item">
                  <span className="placeholder-icon comment-icon" aria-hidden="true">···</span>
                  <span>Comments coming soon</span>
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  )
}



export default Social