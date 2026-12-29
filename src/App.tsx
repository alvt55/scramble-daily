
import { useEffect, useRef, useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import { supabase } from './utils/supabase'
import './App.css'

type TimerState = 'idle' | 'holding' | 'ready' | 'running' | 'stopped'

function App() {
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
      const today = new Date().toLocaleDateString('en-CA')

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
    <>
    
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>

        <h1>Daily Solve</h1>
      </section>

      <section id="next-steps">
        <div id="docs">
          <h2>Today's Scramble</h2>
          <p>{scramble ?? 'Loading scramble...'}</p>
        </div>
        {scrambleLoading ? (
          <p>Loading scramble...</p>
        ) : scrambleError ? (
          <p>{scrambleError}</p>
        ) : (
          <p>{scramble}</p>
        )}

        <div id="social">
          <h2>Timer</h2>

          <div
            style={{
              fontSize: '64px',
              fontWeight: 'bold',
              color:
                timerState === 'ready'
                  ? '#16a34a'
                  : timerState === 'holding'
                    ? '#eab308'
                    : 'inherit',
              userSelect: 'none',
            }}
          >
            {timerState === 'running'
              ? formatTime(currentTime)
              : formatTime(elapsed)}
          </div>

          <p>
            {timerState === 'idle' && 'Hold SPACE to prepare'}
            {timerState === 'holding' && 'Keep holding...'}
            {timerState === 'ready' && 'Release to start!'}
            {timerState === 'running' && 'Press SPACE to stop'}
            {timerState === 'stopped' && 'Press SPACE for another solve'}
          </p>
        </div>
        <button onClick={submitTime}>Submit Time</button>
        {submitMessage && <p>{submitMessage}</p>}
      </section>
    </>
  )
}

export default App
