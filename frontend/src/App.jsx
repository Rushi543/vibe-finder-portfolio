import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { mergeUserProfiles } from './lib/api'
import { supabase } from './lib/supabase'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Explore from './pages/Explore'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

function ProtectedRoute({ children }) {
  const { session, loading } = useAuth()
  if (loading) {
    return <FullPageStatus>LOADING...</FullPageStatus>
  }
  if (!session) return <Navigate to="/" replace />
  return children
}

function FullPageStatus({ children }) {
  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: 'var(--muted)', fontSize: '0.75rem', letterSpacing: '0.14em' }}>
      {children}
    </div>
  )
}

function getAppUserId(session) {
  const user = session?.user
  if (!user) return ''

  const metadataUserId = user.user_metadata?.app_user_id || user.user_metadata?.canonical_user_id
  if (metadataUserId) return metadataUserId
  if (user.email) return user.email
  return user.id
}

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [appUserId, setAppUserId] = useState('')
  const mergedUserIdsRef = useRef(new Set())

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session)
      })
      .catch((error) => {
        console.error('Failed to read Supabase session', error)
      })
      .finally(() => {
        setLoading(false)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user) {
      setAppUserId('')
      return
    }

    const authUserId = session.user.id
    const canonicalUserId = getAppUserId(session)
    setAppUserId(canonicalUserId)

    if (!authUserId || !canonicalUserId || canonicalUserId === authUserId) return

    const mergeKey = `${authUserId}:${canonicalUserId}`
    if (mergedUserIdsRef.current.has(mergeKey)) return
    mergedUserIdsRef.current.add(mergeKey)

    const label = session.user.user_metadata?.full_name || session.user.email || canonicalUserId

    mergeUserProfiles(authUserId, canonicalUserId, label).catch((error) => {
      console.error('Failed to merge user profiles', error)
    })

    supabase.auth.updateUser({ data: { app_user_id: canonicalUserId } }).catch((error) => {
      console.error('Failed to persist app user id', error)
    })
  }, [session])

  if (loading) {
    return <FullPageStatus>LOADING...</FullPageStatus>
  }

  return (
    <AuthContext.Provider value={{ session, loading, appUserId }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={session ? <Navigate to="/dashboard" replace /> : <Landing />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/explore" element={<ProtectedRoute><Explore /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to={session ? '/dashboard' : '/'} replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  )
}
