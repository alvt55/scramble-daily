import { useEffect, useRef, useState } from 'react'
import { supabase } from './utils/supabase'
import { getDailyDate } from './utils/dailyDate'
import './social.css'

type TimerState = 'idle' | 'holding' | 'ready' | 'running' | 'stopped'

function Home() {
  const [scramble, setScramble] = useState<string | null>(null)
  const [submitMessage, setSubmitMessage] = useState<string | null>(null)
  const scrambleIdRef = useRef<string | null>(null) 

  // Timer state
  const [timerState, setTimerState] = useState<TimerState>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)


  const [scrambleLoading, setScrambleLoading] = useState(true)
  const [scrambleError, setScrambleError] = useState<string | null>(null)


  // Refs for precise timing and keyboard handling
  const startTimeRef = useRef<number | null>(null)
  const holdTimeoutRef = useRef<number | null>(null)
  const timerStateRef = useRef<TimerState>('idle')

  function updateTimerState(state: TimerState) {
    timerStateRef.current = state
    setTimerState(state)
  }

  useEffect(() => {
    let cancelled = false

    async function signIn() {

      const { data: {session}} = await supabase.auth.getSession()

      if (!session) {
        const { error } = await supabase.auth.signInAnonymously()
    
        if (error) {
          console.log(error)
          return 
        }
      }
    }

    async function loadScramble() {
      const today = getDailyDate()

      const { data, error } = await supabase
        .from('scramble')
        .select('scramble, scramble_id')
        .eq('date', today)
        .single()

      if (cancelled) return

      if (error) {
        console.error(error)
        setScrambleError('Couldn\'t load today\'s scramble.')
        setScrambleLoading(false)
        return
      }

      scrambleIdRef.current = data.scramble_id
      setScramble(data.scramble)
      setScrambleLoading(false)
    }

    loadScramble()
    signIn()

    return () => {
      cancelled = true // preventing state changes after unmount
    }
  }, [])

  // Timer keyboard controls
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.repeat) return

      // Don't activate timer when typing in an input
      if (
        event.target instanceof HTMLElement &&
        (event.target.tagName === 'INPUT' ||
          event.target.tagName === 'TEXTAREA' ||
          event.target.isContentEditable)
      ) return

      event.preventDefault()

      const state = timerStateRef.current

      // Stop timer
      if (state === 'running') {
        const finishTime = Date.now()
        const startTime = startTimeRef.current

        if (startTime !== null) {
          setElapsed(finishTime - startTime)
        }

        startTimeRef.current = null
        updateTimerState('stopped')
        return
      }

      // Prepare timer
      if (state === 'idle' || state === 'stopped') {
        updateTimerState('holding')

        holdTimeoutRef.current = window.setTimeout(() => {
          if (timerStateRef.current === 'holding') {
            updateTimerState('ready')
          }
        }, 500)
      }
    }

    function handleKeyUp(event: KeyboardEvent) {
      if (event.code !== 'Space') return

      if (holdTimeoutRef.current !== null) {
        clearTimeout(holdTimeoutRef.current)
        holdTimeoutRef.current = null
      }

      const state = timerStateRef.current

      // Released too early: don't start
      if (state === 'holding') {
        updateTimerState('idle')
        return
      }

      // Start timer on release
      if (state === 'ready') {
        startTimeRef.current = Date.now()
        setElapsed(0)
        setCurrentTime(0)
        updateTimerState('running')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)

      if (holdTimeoutRef.current !== null) {
        clearTimeout(holdTimeoutRef.current)
      }
    }
  }, [])

  // Refresh displayed time while running
  useEffect(() => {
    if (timerState !== 'running') return

    const interval = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        setCurrentTime(Date.now() - startTimeRef.current)
      }
    }, 10)

    return () => clearInterval(interval)
  }, [timerState])

  // Format milliseconds into seconds with hundredths
  function formatTime(ms: number) {
    return (ms / 1000).toFixed(2)
  }

  

  async function submitTime() {

    if (elapsed <= 0 || timerState !== 'stopped') { 
      console.log(`submitted invalid time: ${elapsed}`)
      setSubmitMessage('Please enter a valid timer state')
      return
    }
      
    const { data: {session}} = await supabase.auth.getSession()

    if (!session) {
      console.log('submitted time without auth')
      setSubmitMessage('Please login as guest or with an account')
      return
    }

    if (!scrambleIdRef.current) {
      console.log('submitted time without scramble_id')
      setSubmitMessage('Please try again, issues with scramble')
      return
    }

    const { data } = await supabase
      .from('solves')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('scramble_id', scrambleIdRef.current)
      .single()

    if (data) {
      console.log('submitted time for already solved scramble')
      setSubmitMessage('You have already submitted a solve for today\'s scramble.')
      return
    }


    const { error } = await supabase
      .from('solves')
      .insert({ user_id: session.user.id, scramble_id: scrambleIdRef.current, solve_time: elapsed})

    if (error) {
      console.error(error)
      setSubmitMessage('Failed to submit solve. Please try again.')
    } else {
      setSubmitMessage(`Submitted time ${formatTime(elapsed)}`)
    }
    

  }



  return (
    <main className="home-page">
      <section className="home-scramble">
        <p className="social-eyebrow">TODAY'S SCRAMBLE</p>
        {scrambleLoading ? (
          <p className="home-scramble-message" role="status">Loading scramble...</p>
        ) : scrambleError ? (
          <p className="home-scramble-message feed-error" role="alert">{scrambleError}</p>
        ) : (
          <code className="home-scramble-code">{scramble}</code>
        )}
      </section>

      <section className="home-timer" aria-label="Solve timer">
        <div className="home-timer-readout">
          <p className="social-eyebrow">DAILY SOLVE</p>
          <p className={`home-time timer-${timerState}`} aria-live="off">
            {timerState === 'running' ? formatTime(currentTime) : formatTime(elapsed)}
            <span>s</span>
          </p>
          <p className="home-timer-instruction" role="status">
            {timerState === 'idle' && 'Hold SPACE to prepare'}
            {timerState === 'holding' && 'Keep holding...'}
            {timerState === 'ready' && 'Release to start!'}
            {timerState === 'running' && 'Press SPACE to stop'}
            {timerState === 'stopped' && 'Press SPACE for another solve'}
          </p>
          <button className="home-submit" onClick={submitTime}>Submit time</button>
          {submitMessage && <p className="home-submit-message" role="status">{submitMessage}</p>}
        </div>
      </section>
    </main>
  )
}

export default Home