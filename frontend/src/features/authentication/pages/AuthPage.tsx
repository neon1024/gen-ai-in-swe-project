import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ApiError } from '../../../lib/api/client'
import { login, register } from '../api/authentication'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { AuthLayout } from '../components/AuthLayout'
import { Notice } from '../../../components/ui/notice'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const isRegister = useLocation().pathname === '/signup'
  const navigate = useNavigate()
  const { isAuthenticated, setUser } = useAuth()
  const [values, setValues] = useState({ email: '', password: '', username: '', displayName: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isAuthenticated) navigate('/events', { replace: true })
  }, [isAuthenticated, navigate])

  if (isAuthenticated) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      if (isRegister) {
        await register(values)
        toast.success('Account created. You can now sign in.')
        navigate('/check-email', {
          state: { email: values.email }
        })
      } else {
        const session = await login(values.email, values.password)
        setUser(session)
        toast.success(`Welcome, ${session.displayName}`)
        navigate('/')
      }
    } catch (error) {
      setError((error instanceof ApiError && error.message) || 'Unable to complete the request')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title={isRegister ? 'Create your campus account' : 'Welcome back'}>
      <form onSubmit={handleSubmit} className="form-stack">
        {error && <Notice tone="error" className="my-0">{error}</Notice>}
        {isRegister && (
          <>
            <label className="field-label">
              Display name
              <Input id="displayName" autoComplete="name" required value={values.displayName} onChange={(e) => setValues({ ...values, displayName: e.target.value })} />
            </label>
            <label className="field-label">
              Username
              <Input id="username" autoComplete="username" required value={values.username} onChange={(e) => setValues({ ...values, username: e.target.value })} />
            </label>
          </>
        )}
        <label className="field-label">
          Email
          <Input id="email" type="email" autoComplete="email" required value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
        </label>
        <label className="field-label">
          Password
          <Input id="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={8} value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} />
        </label>
        <Button type="submit" disabled={loading}>{loading ? 'Working...' : isRegister ? 'Create account' : 'Sign in'}</Button>
      </form>
      <p className="text-muted-foreground">
        {isRegister ? 'Already have an account?' : 'New to UBB Events?'}{' '}
        <Link className="text-link" onClick={() => setError(null)} to={isRegister ? '/login' : '/signup'}>{isRegister ? 'Sign in' : 'Create one'}</Link>
      </p>
    </AuthLayout>
  )
}
