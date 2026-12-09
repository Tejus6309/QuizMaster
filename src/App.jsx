import { useState, useCallback, Component, useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import LandingScreen from './routes/LandingScreen.jsx'
import { questionBank } from './data/questionBank.js'
import NotFound from './routes/NotFound.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useQuizStore } from './store/useQuizStore.js'
import { useToast } from './context/ToastContext.jsx'
import { databaseEnabled } from './lib/databaseApi.js'
import { rememberDatabaseResult, refreshDatabaseHistory } from './utils/storage.js'
import { Brain } from './components/icons/Icons.jsx'

const ExploreScreen = lazy(() => import('./routes/ExploreScreen.jsx'))
const CollectionsScreen = lazy(() => import('./routes/CollectionsScreen.jsx'))
const ConfigScreen = lazy(() => import('./routes/ConfigScreen.jsx'))
const AuthScreen = lazy(() => import('./routes/AuthScreen.jsx'))
const QuizScreen = lazy(() => import('./routes/QuizScreen.jsx'))
const ResultScreen = lazy(() => import('./routes/ResultScreen.jsx'))
const HistoryScreen = lazy(() => import('./routes/HistoryScreen.jsx'))
const ProfileScreen = lazy(() => import('./routes/ProfileScreen.jsx'))
const DashboardScreen = lazy(() => import('./routes/DashboardScreen.jsx'))
const StudyDeckScreen = lazy(() => import('./routes/StudyDeckScreen.jsx'))

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('QuizApp ErrorBoundary caught an error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ textAlign: 'center', padding: '40px 20px' }}>
          <h2>Something went wrong</h2>
          <p style={{ color: '#536560', margin: '12px 0 24px' }}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            className="btn btn--primary"
            onClick={() => {
              this.setState({ hasError: false, error: null })
              window.location.href = '/'
            }}
          >
            Return to Start
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

const defaultConfig = {
  category: 'all',
  difficulty: 'all',
  count: 10,
  customQuestions: null,
}

export default function App() {
  const { user, loading } = useAuth()
  const { showToast } = useToast()
  const { initUserSession } = useQuizStore()
  const [config, setConfig] = useState(defaultConfig)
  const [result, setResult] = useState(null)
  const navigate = useNavigate()

  // Sync user scoped storage in Zustand on auth change
  useEffect(() => {
    initUserSession(user?.id)
    if (databaseEnabled && user) {
      refreshDatabaseHistory(user).then((result) => {
        if (!result.success && result.error) showToast(result.error, 'error')
      })
    }
  }, [user, initUserSession, showToast])

  useEffect(() => {
    const report = (event) => showToast(event.detail, 'error')
    window.addEventListener('quizmaster-database-error', report)
    return () => window.removeEventListener('quizmaster-database-error', report)
  }, [showToast])

  const handleStart = useCallback(() => {
    setResult(null)
    navigate('/quiz')
  }, [navigate])

  const handleFinish = useCallback((quizResult) => {
    if (databaseEnabled && quizResult?.savedResult && user) {
      quizResult = { ...quizResult, savedResult: rememberDatabaseResult(user.id, quizResult.savedResult) }
    }
    setResult(quizResult)
    navigate('/result')
  }, [navigate, user])

  const handleRestart = useCallback(() => {
    setResult(null)
    navigate('/quiz')
  }, [navigate])

  const handleHome = useCallback(() => {
    setResult(null)
    setConfig(defaultConfig)
    navigate('/setup')
  }, [navigate])

  const handleViewHistory = useCallback(() => {
    navigate('/history')
  }, [navigate])

  const handleRetryWrong = useCallback((wrongQuestions) => {
    if (!wrongQuestions || wrongQuestions.length === 0) return
    setResult(null)
    setConfig((prev) => ({
      ...prev,
      category: prev.category || 'all',
      difficulty: prev.difficulty || 'all',
      count: wrongQuestions.length,
      customQuestions: wrongQuestions,
      quizMode: 'RETRY',
    }))
    navigate('/quiz')
  }, [navigate])

  const handleStartCustomQuiz = useCallback((customQuestionsList, categoryTitle = 'Custom Deck') => {
    if (!customQuestionsList || customQuestionsList.length === 0) return
    setResult(null)
    setConfig({
      category: categoryTitle,
      difficulty: 'mixed',
      count: customQuestionsList.length,
      customQuestions: customQuestionsList,
      quizMode: /cart/i.test(categoryTitle) ? 'CART' : 'CUSTOM',
    })
    navigate('/quiz')
  }, [navigate])

  const handleStartSubject = useCallback((category, difficulty, count) => {
    const questions = questionBank.filter(q => q.category === category &&
      (difficulty === 'all' || q.difficulty === difficulty)).slice(0, count)
    setResult(null)
    setConfig({ category, difficulty, count: questions.length, customQuestions: questions, quizMode: 'CURATED' })
    navigate('/quiz')
  }, [navigate])

  if (loading) {
    return (
      <div
        className="app"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '80vh',
          gap: '18px',
        }}
      >
        <div className="qm-navbar__logo-icon" style={{ width: '48px', height: '48px' }}>
          <Brain />
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontWeight: 600 }}>Loading QuizMaster...</p>
      </div>
    )
  }

  return (
    <div className="app">
      {user && <Navbar />}
      <ErrorBoundary>
        <Suspense fallback={<p role="status" className="qm-route-loading">Loading page...</p>}>
          <Routes>
            <Route path="/login" element={<AuthScreen defaultMode="login" />} />
            <Route path="/signup" element={<AuthScreen defaultMode="signup" />} />
            <Route path="/register" element={<AuthScreen defaultMode="signup" />} />
            <Route path="/auth" element={<AuthScreen defaultMode="signup" />} />

            {/* All functional pages require a signed-in account. */}
            <Route element={<ProtectedRoute user={user} />}>
              <Route path="/" element={<LandingScreen onStart={handleStartSubject} />} />
              <Route path="/explore" element={<ExploreScreen onStart={handleStartSubject} />} />
              <Route path="/manage" element={<CollectionsScreen onStart={handleStartCustomQuiz} />} />
              <Route path="/setup" element={<ConfigScreen config={config} setConfig={setConfig}
                onStart={handleStart} onViewHistory={handleViewHistory} onStartCustomQuiz={handleStartCustomQuiz} />} />
              <Route path="/quiz" element={<QuizScreen config={config} onFinish={handleFinish} />} />
              <Route path="/result" element={<ResultScreen result={result} config={config}
                onRestart={handleRestart} onHome={handleHome} onRetryWrong={handleRetryWrong}
                onViewHistory={handleViewHistory} />} />
              <Route path="/dashboard" element={<DashboardScreen onStartCustomQuiz={handleStartCustomQuiz} />} />
              <Route path="/deck/:tab?" element={<StudyDeckScreen onStartCustomQuiz={handleStartCustomQuiz} />} />
              <Route path="/history" element={<HistoryScreen onHome={handleHome} />} />
              <Route path="/profile" element={<ProfileScreen />} />
            </Route>
            <Route path="*" element={user ? <NotFound /> : <Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      {user && <footer className="qm-site-footer"><span>QuizMaster · Learn something new every day.</span><span>FEE-II • Personalized learning</span></footer>}
    </div>
  )
}
