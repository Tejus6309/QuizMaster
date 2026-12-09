import { useState, useMemo, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { validateRegistration } from '../utils/registration.js'
import { useAuth } from '../context/AuthContext.jsx'
import { Brain, Mail, Lock, User, Eye, EyeOff, ArrowRight, Trophy, Flame, CheckCircle2 } from '../components/icons/Icons.jsx'

// Reusable controlled input, with an optional password visibility button.
function AuthField({ label, name, icon: Icon, onChange, secret, ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="qm-auth-field">
      <label htmlFor={name}>{label}</label>
      <div className="qm-auth-input">
        <Icon />
        <input id={name} name={name} onChange={onChange} required
          {...props} type={secret ? (visible ? 'text' : 'password') : props.type} />
        {secret && <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</button>}
      </div>
    </div>
  )
}

export default function AuthScreen({ defaultMode = 'login' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const afterLogin = location.state?.from?.pathname || '/'
  const { user, signIn, signUp, authError, setAuthError } = useAuth()
  const initialMode = new URLSearchParams(location.search).get('mode') || defaultMode
  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login')
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [rememberMe, setRememberMe] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const signup = mode === 'signup'

  // Keep the auth screen in sync with direct links and browser history.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (['/signup', '/register'].includes(location.pathname)) setMode('signup')
    else if (location.pathname === '/login') setMode('login')
    setFeedback(null)
    setAuthError(null)
  }, [location.pathname, setAuthError])

  useEffect(() => {
    if (user && afterLogin !== location.pathname) navigate(afterLogin, { replace: true })
  }, [user, navigate, afterLogin, location.pathname])

  const strength = useMemo(() => {
    const { password } = form
    let score = 0
    if (password.length >= 6) score++
    if (password.length >= 8) score++
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
    if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score++
    if (score <= 1) return { width: '25%', label: 'Weak', color: '#b91c1c' }
    if (score === 2) return { width: '50%', label: 'Fair', color: '#92400e' }
    if (score === 3) return { width: '75%', label: 'Good', color: '#155e59' }
    return { width: '100%', label: 'Strong', color: '#047857' }
  }, [form])

  function changeField(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setFeedback(null)
    setAuthError(null)
  }

  // Use the existing MySQL authentication functions and validation.
  async function handleSubmit(e) {
    e.preventDefault()
    setFeedback(null)
    setAuthError(null)
    const { email, password, fullName } = form
    const error = signup ? validateRegistration(form) :
      (!email.trim() || !password ? 'Please enter both email and password.' : '')
    if (error) {
      setFeedback({ type: 'error', message: error })
      return
    }
    setIsSubmitting(true)
    const result = signup ? await signUp({ email, password, fullName }) :
      await signIn({ email, password, rememberMe })
    setIsSubmitting(false)
    setFeedback(result.success ? { type: 'success', message: 'Success! Redirecting...' } :
      { type: 'error', message: result.error || (signup ? 'Registration failed.' : 'Invalid credentials.') })
  }

  return (
    <main className="qm-auth-page">
      <div className="qm-auth-panel">
        <aside className="qm-auth-brand">
          <div className="qm-auth-logo"><Brain /><span>Quiz<b>Master</b></span></div>
          <div className="qm-auth-story">
            <span className="qm-auth-eyebrow">YOUR DAILY DOSE OF KNOWLEDGE</span>
            <h1>Stay curious.<br /> <em>Keep growing.</em></h1>
            <p>Challenge yourself, explore new subjects and make learning a habit.</p>
            <ul className="qm-auth-features">
              <li><span><Brain /></span><div><strong>Explore &amp; practise</strong><p>Discover quizzes across your favourite subjects.</p></div></li>
              <li><span><Trophy /></span><div><strong>See your progress</strong><p>Track your scores and personal achievements.</p></div></li>
              <li><span><Flame /></span><div><strong>Learn from mistakes</strong><p>Review answers and retry challenging questions.</p></div></li>
            </ul>
          </div>
          <p className="qm-auth-motto">Small steps. Big knowledge.</p>
        </aside>

        <section className="qm-auth-form-side" aria-label="Account access">
          <div className="qm-auth-form-wrap">
            <div className="qm-auth-tabs" aria-label="Account options">
              <button type="button" aria-pressed={!signup} disabled={isSubmitting} onClick={() => switchMode('login')}>Sign In</button>
              <button type="button" aria-pressed={signup} disabled={isSubmitting} onClick={() => switchMode('signup')}>Create Account</button>
            </div>
            <header className="qm-auth-heading">
              <span className="qm-auth-kicker">{signup ? 'GET STARTED' : 'WELCOME BACK'}</span>
              <h2>{signup ? 'Create your account' : 'Sign in to QuizMaster'}</h2>
              <p>{signup ? 'Start building your knowledge, one quiz at a time.' : 'Pick up right where you left off.'}</p>
            </header>
            {(feedback || authError) && <p role={feedback?.type === 'success' ? 'status' : 'alert'}
              className={'qm-auth-feedback ' + (feedback?.type === 'success' ? 'qm-auth-success' : '')}>{feedback?.message || authError}</p>}
            <form className="qm-auth-form" onSubmit={handleSubmit} noValidate>
              {signup && <AuthField label="Full Name" name="fullName" icon={User} placeholder="Your full name" autoComplete="name" value={form.fullName} onChange={changeField} />}
              <AuthField label="Email Address" name="email" icon={Mail} type="email" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={changeField} />
              <AuthField label="Password" name="password" icon={Lock} secret placeholder={signup ? 'At least 6 characters' : 'Enter your password'} autoComplete={signup ? 'new-password' : 'current-password'} value={form.password} onChange={changeField} />
              {signup && form.password && <div className="qm-auth-strength">
                <div><span style={{ width: strength.width, background: strength.color }} /></div>
                <span style={{ color: strength.color }}>Strength: {strength.label}</span>
              </div>}
              {signup ? <AuthField label="Confirm Password" name="confirmPassword" icon={Lock} secret placeholder="Repeat your password" autoComplete="new-password" value={form.confirmPassword} onChange={changeField} /> :
                <label className="qm-auth-remember"><input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} /> Remember my session</label>}
              <button className="qm-auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Processing...' : signup ? 'Create Your Account' : 'Sign In to QuizMaster'} <ArrowRight />
              </button>
            </form>
            <p className="qm-auth-note"><CheckCircle2 /> Your learning progress stays with your account.</p>
          </div>
        </section>
      </div>
    </main>
  )
}
