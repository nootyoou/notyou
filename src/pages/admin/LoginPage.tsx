import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/common/Button'
import { FormInput } from '@/components/admin/FormInput'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'

export function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [failures, setFailures] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)

  if (loading) return <LoadingSpinner fullPage label="Checking session…" />
  if (isAuthenticated) return <Navigate to="/admin/management" replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (Date.now() < lockedUntil) {
      setError('Too many attempts. Wait a moment and try again.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await login(username.trim(), password)
      navigate('/admin/management', { replace: true })
    } catch (err) {
      const n = failures + 1
      setFailures(n)
      // UX throttle only — real brute-force protection is Supabase Auth's rate limit.
      if (n >= 3) setLockedUntil(Date.now() + Math.min(2 ** (n - 3), 60) * 5000)
      setError('Email or password is incorrect.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Admin sign in</h1>
        <p>Manage the Identity, Intellect, and Passion pages.</p>
        {error && <div className="modal-error">{error}</div>}
        <FormInput
          label="Email"
          name="email"
          type="email"
          required
          value={username}
          onChange={setUsername}
        />
        <FormInput
          label="Password"
          name="password"
          type="password"
          required
          value={password}
          onChange={setPassword}
        />
        <Button type="submit" variant="primary" fullWidth loading={submitting}>
          Sign in
        </Button>
      </form>
    </div>
  )
}
