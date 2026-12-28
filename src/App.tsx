
import { useEffect, useRef, useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import { supabase } from './utils/supabase'
import './App.css'

type TimerState = 'idle' | 'holding' | 'ready' | 'running' | 'stopped'

function App() {
  const [scramble, setScramble] = useState<string | null>(null)

  // Timer state
  const [timerState, setTimerState] = useState<TimerState>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)

  // Refs for precise timing and keyboard handling
  const startTimeRef = useRef<number | null>(null)
  const holdTimeoutRef = useRef<number | null>(null)
  const timerStateRef = useRef<TimerState>('idle')

  function updateTimerState(state: TimerState) {
    timerStateRef.current = state
    setTimerState(state)
  }

  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA')

    async function getScramble() {
      const { data, error } = await supabase
        .from('scramble')
        .select('scramble')
        .eq('date', today)
        .single()

      if (error) {
        console.log(error)
        return
      }

      setScramble(data.scramble)
    }

    getScramble()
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

  async function signIn() {
    const { data, error } = await supabase.auth.signInAnonymously()
    console.log(data)
    console.log(error)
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

        <button type="button" onClick={signIn}>
          Sign in anonymously
        </button>
      </section>

      <section id="next-steps">
        <div id="docs">
          <h2>Today's Scramble</h2>
          <p>{scramble ?? 'Loading scramble...'}</p>
        </div>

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
        {/* TODO: submit button which wires to supabase insert for this user, only works if elapsed is > 0  */}
      </section>
    </>
  )
}

export default App
