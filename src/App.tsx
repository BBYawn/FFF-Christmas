import type { ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2, TriangleAlert } from 'lucide-react'
import { Toaster } from 'sonner'
import { Snowfall } from './components/Snowfall'
import { useGameState } from './hooks/useGameState'
import { useSession } from './hooks/useSession'
import { supabaseConfigured } from './lib/supabase'
import { LoginPage } from './pages/LoginPage'
import { MainScreen } from './pages/MainScreen'

export default function App() {
  const session = useSession()
  const data = useGameState()

  return (
    <>
      <Snowfall />
      <Toaster theme="dark" position="top-center" richColors closeButton />
      {!supabaseConfigured ? (
        <Notice title="Supabase is not configured">
          Set <code className="text-white">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-white">VITE_SUPABASE_ANON_KEY</code> (see README).
        </Notice>
      ) : data.error && !data.game ? (
        <Notice title="Couldn't reach the database">{data.error}</Notice>
      ) : session.loading || data.loading || !data.game ? (
        <div className="grid min-h-dvh place-items-center">
          <Loader2 className="size-8 animate-spin text-white/50" />
        </div>
      ) : (
        <HashRouter>
          <Routes>
            <Route
              path="/login"
              element={
                session.me ? (
                  <Navigate to="/" replace />
                ) : (
                  <LoginPage users={data.users} colors={data.colors} onSignedIn={session.signIn} />
                )
              }
            />
            <Route
              path="/"
              element={
                session.me && session.token ? (
                  <MainScreen
                    token={session.token}
                    me={session.me}
                    data={{ ...data, game: data.game }}
                    onSignOut={session.signOut}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      )}
    </>
  )
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className="glass-strong max-w-md rounded-3xl p-6 text-center">
        <TriangleAlert className="mx-auto mb-3 size-8 text-amber-300" />
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="mt-2 text-white/65">{children}</p>
      </div>
    </div>
  )
}
