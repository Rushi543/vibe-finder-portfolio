import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import styles from './Landing.module.css'

export default function Landing() {
  const [loading, setLoading] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [dots, setDots] = useState([])

  useEffect(() => {
    setDots(
      Array.from({ length: 52 }, (_, index) => ({
        id: index,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2 + 1,
        delay: Math.random() * 5,
        duration: Math.random() * 5 + 4,
      })),
    )
  }, [])

  async function handleGoogleLogin() {
    setLoading(true)
    setAuthError('')
    setAuthMessage('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })

    if (error) {
      setLoading(false)
      setAuthError(error.message || 'Google sign-in failed')
      console.error(error)
    }
  }

  async function handleEmailAuth(mode) {
    if (!email.trim() || !password.trim()) {
      setAuthError('Please enter both your email and password.')
      return
    }

    setEmailLoading(true)
    setAuthError('')
    setAuthMessage('')

    try {
      const { error } = mode === 'signIn'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password })

      if (error) {
        setAuthError(error.message || 'Email authentication failed')
      } else if (mode === 'signUp') {
        setAuthMessage('Account created. Check your inbox if confirmation is required.')
      } else {
        setAuthMessage('Signed in successfully. Redirecting...')
      }
    } finally {
      setEmailLoading(false)
    }
  }

  return (
    <div className={styles.root}>
      <div className={styles.grid} />
      <div className={styles.orbA} />
      <div className={styles.orbB} />

      <div className={styles.particles}>
        {dots.map((dot) => (
          <span
            key={dot.id}
            className={styles.particle}
            style={{
              left: `${dot.x}%`,
              top: `${dot.y}%`,
              width: dot.size,
              height: dot.size,
              animationDelay: `${dot.delay}s`,
              animationDuration: `${dot.duration}s`,
            }}
          />
        ))}
      </div>

      <main className={styles.content}>
        <div className={styles.eyebrow}>Vector Space Hackathon</div>
        <h1 className={styles.title}>
          Vibe<span>Finder</span>
        </h1>
        <p className={styles.subtitle}>
          Map people by what they build and what they play.
          <br />
          Continue with Google or email to get started.
        </p>

        <div className={styles.authCard}>
          <div className={styles.authForm}>
            <input
              className={styles.input}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              autoComplete="email"
            />
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              autoComplete="current-password"
            />
            <div className={styles.authButtons}>
              <button className={styles.authButton} onClick={() => handleEmailAuth('signIn')} disabled={emailLoading}>
                {emailLoading ? 'Signing in...' : 'Sign in with email'}
              </button>
              <button className={styles.authButtonSecondary} onClick={() => handleEmailAuth('signUp')} disabled={emailLoading}>
                {emailLoading ? 'Creating account...' : 'Create account'}
              </button>
            </div>
          </div>

          <div className={styles.divider}>or</div>

          <button className={styles.googleButton} onClick={handleGoogleLogin} disabled={loading || emailLoading}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {loading ? 'Redirecting...' : 'Continue with Google'}
          </button>
        </div>

        {authError && <p className={styles.errorText}>{authError}</p>}
        {authMessage && <p className={styles.successText}>{authMessage}</p>}
        <p className={styles.note}>We only use your connected account activity to build a vector profile.</p>
      </main>
    </div>
  )
}
