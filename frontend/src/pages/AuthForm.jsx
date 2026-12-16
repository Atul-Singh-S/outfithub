import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { errMsg } from '../api/client'
import PasswordInput from '../components/PasswordInput'
import { useAuth } from '../context/AuthContext'

export default function AuthForm({ mode }) {
  const isSignup = mode === 'signup'
  const { login, signup } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      if (isSignup) await signup(form.name, form.email, form.password)
      else await login(form.email, form.password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto w-full max-w-md py-6">
      <form onSubmit={submit} className="auth-card">
        <p className="eyebrow">{isSignup ? 'Join OutfitHub' : 'Sign in'}</p>
        <h1 className="text-4xl">{isSignup ? <>Create your <em className="italic">account</em></> : <>Welcome <em className="italic">back</em></>}</h1>
        {isSignup && (
          <div><label className="label">Name</label><input className="input" required minLength={2} value={form.name} onChange={set('name')} /></div>
        )}
        <div><label className="label">Email</label><input className="input" type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label">Password</label>
            {!isSignup && <Link to="/forgot-password" className="mb-1 text-xs text-muted underline hover:text-ink">Forgot password?</Link>}
          </div>
          <PasswordInput value={form.password} onChange={set('password')} minLength={isSignup ? 8 : 1} autoComplete={isSignup ? 'new-password' : 'current-password'} />
          {isSignup && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
        <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Please wait…' : isSignup ? 'Sign up' : 'Sign in'}</button>
        <p className="text-center text-sm text-muted">
          {isSignup ? <>Already have an account? <Link className="text-ink underline" to="/login">Sign in</Link></>
                    : <>New here? <Link className="text-ink underline" to="/signup">Create an account</Link></>}
        </p>
      </form>
    </div>
  )
}
