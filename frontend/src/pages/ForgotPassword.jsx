import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api/client'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const { data } = await api.post('/auth/forgot-password', { email })
      setDone(data.message)
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto w-full max-w-md py-6">
      <div className="auth-card">
        <p className="eyebrow">Account help</p>
        <h1 className="text-4xl">Forgot your <em className="italic">password?</em></h1>
        {done ? (
          <>
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-300">{done}</p>
            <p className="text-sm text-muted">The link works for 30 minutes. Check your spam folder if you don't see it.</p>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-muted">Enter your email and we'll send you a link to choose a new password.</p>
            <div><label className="label">Email</label><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
            <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          </form>
        )}
        <p className="text-center text-sm"><Link to="/login" className="text-muted underline hover:text-ink">Back to sign in</Link></p>
      </div>
    </div>
  )
}
