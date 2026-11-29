import { useState } from 'react'
import { supabase } from '../supabase'
import './Auth.css'

function Auth() {
  const [isLogin, setIsLogin] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!isLogin && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match!')
      return
    }

    setLoading(true)

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        })

        if (error) throw error

        setSuccess('Login successful!')
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              full_name: formData.fullName,
            },
            emailRedirectTo: window.location.origin,
          },
        })

        if (error) throw error

        if (data.session) {
          setSuccess('Account created successfully! Opening dashboard...')
        } else {
          setSuccess(
            'Account created! Please verify your email. You will be redirected to the website after confirmation.'
          )
        }

        setFormData({
          fullName: '',
          email: '',
          password: '',
          confirmPassword: '',
        })
      }
    } catch (error) {
      setError(error.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <span className="auth-brand-icon">✦</span>
          AI Doubt Exchange
        </div>

        <div className="auth-message">
          <span className="auth-tag">YOUR LEARNING COMMUNITY</span>
          <h1>
            Learn together.<br />
            <span>Grow together.</span>
          </h1>

          <p>
            A place where students ask questions, share knowledge
            and help each other understand better.
          </p>

          <div className="auth-feature">
            <span>✦</span>
            Learn from fellow students
          </div>

          <div className="auth-feature">
            <span>✦</span>
            Compare answers with AI
          </div>

          <div className="auth-feature">
            <span>✦</span>
            Build your learning profile
          </div>
        </div>

        <p className="auth-footer">Learning is better together.</p>
      </div>

      <div className="auth-right">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            ✦ AI Doubt Exchange
          </div>

          <span className="auth-welcome">
            {isLogin ? 'WELCOME BACK' : 'GET STARTED'}
          </span>

          <h2>
            {isLogin ? 'Sign in to your account' : 'Create your account'}
          </h2>

          <p className="auth-subtitle">
            {isLogin
              ? 'Continue your learning journey.'
              : 'Join a community of curious learners.'}
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={!isLogin ? 'selected' : ''}
              onClick={() => {
                setIsLogin(false)
                setError('')
                setSuccess('')
              }}
            >
              Sign Up
            </button>

            <button
              type="button"
              className={isLogin ? 'selected' : ''}
              onClick={() => {
                setIsLogin(true)
                setError('')
                setSuccess('')
              }}
            >
              Login
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <div className="auth-field">
                <label>Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="auth-field">
              <label>Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                minLength={6}
                required
              />
            </div>

            {!isLogin && (
              <div className="auth-field">
                <label>Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  minLength={6}
                  required
                />
              </div>
            )}

            <label className="show-password">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show password
            </label>

            {error && (
              <p role="alert" style={{ color: '#dc2626', fontSize: '14px' }}>
                {error}
              </p>
            )}

            {success && (
              <p role="status" style={{ color: '#16a34a', fontSize: '14px' }}>
                {success}
              </p>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : isLogin
                  ? 'Login to your account'
                  : 'Create Account'}
              {!loading && <span>→</span>}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}

            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin)
                setError('')
                setSuccess('')
              }}
            >
              {isLogin ? 'Sign Up' : 'Login'}
            </button>
          </p>

          <p className="auth-terms">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Auth