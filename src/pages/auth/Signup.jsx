import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { Label, Input, PasswordInput } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import sosLogo from '../../assets/sos-logo.png'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await signUp(email, password, fullName)
    setLoading(false)
    if (error) return toast.error(error.message)
    toast.success('Account created — check your email to confirm, then sign in.')
    // Carry the email over so it's already filled in on the login screen
    navigate('/login', { state: { email } })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper-50 dark:bg-ink-950 px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <img src={sosLogo} alt="SOS Children's Villages" className="h-16 w-auto max-w-full object-contain mb-3" />
          <h1 className="font-display font-bold text-xl text-ink-900 dark:text-paper-100">Create your account</h1>
          <p className="text-sm text-ink-400">New accounts join as Employee by default</p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input id="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Amina Yusuf" />
            </div>
            <div>
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@hospital.org" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <PasswordInput id="password" autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
            </div>
            <Button type="submit" className="w-full" loading={loading}>Create account</Button>
          </form>
        </Card>

        <p className="text-center text-sm text-ink-400 mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-scrub-600 font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
