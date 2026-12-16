import { useState } from 'react'

// Password box with a Show / Hide button.
export default function PasswordInput({ value, onChange, minLength, autoComplete, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        className="input !pr-16" type={show ? 'text' : 'password'} required
        value={value} onChange={onChange} minLength={minLength}
        autoComplete={autoComplete} placeholder={placeholder}
      />
      <button
        type="button" onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 px-3 text-xs text-muted hover:text-ink"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}
