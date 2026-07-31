import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { Label, Input, PasswordInput } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import sosLogo from '../../assets/sos-logo.png'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Pre-fill the email if we just arrived from signup
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await signIn(email, password)
    setLoading(false)
    if (error) return toast.error(error.message)
    toast.success('Welcome back')
    navigate('/')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper-50 dark:bg-ink-950 px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <img src={sosLogo} alt="SOS Children's Villages" className="h-16 w-auto max-w-full object-contain mb-3" />
          <h1 className="font-display font-bold text-xl text-ink-900 dark:text-paper-100">SOS Hospital</h1>
          <p className="text-sm text-ink-400">Ticket Management System</p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@hospital.org" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <Button type="submit" className="w-full" loading={loading}>Sign in</Button>
          </form>
        </Card>

        <p className="text-center text-sm text-ink-400 mt-5">
          New here?{' '}
          <Link to="/signup" className="text-scrub-600 font-medium hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
