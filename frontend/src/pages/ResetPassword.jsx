import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errMsg } from '../api/client'
import PasswordInput from '../components/PasswordInput'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (password !== confirm) return setError('The two passwords do not match')
    setBusy(true); setError('')
    try {
      await api.post('/auth/reset-password', { token, password })
      setDone(true)
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto w-full max-w-md py-6">
      <div className="auth-card">
        <p className="eyebrow">Account help</p>
        <h1 className="text-4xl">Choose a new <em className="italic">password</em></h1>
        {done ? (
          <>
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-300">Password updated. You can now sign in.</p>
            <Link to="/login" className="btn btn-primary w-full py-3">Go to sign in</Link>
          </>
        ) : !token ? (
          <p className="text-sm text-muted">This link is incomplete. <Link to="/forgot-password" className="underline">Request a new one</Link>.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div><label className="label">New password</label><PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete="new-password" /><p className="mt-1 text-xs text-muted">At least 8 characters.</p></div>
            <div><label className="label">Confirm new password</label><PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} autoComplete="new-password" /></div>
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error} {error.includes('expired') && <Link to="/forgot-password" className="underline">Request a new link</Link>}</p>}
            <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
          </form>
        )}
      </div>
    </div>
  )
}
