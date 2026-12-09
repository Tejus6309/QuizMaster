import { useState, useMemo, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useQuizStore } from '../store/useQuizStore.js'
import { useToast } from '../context/ToastContext.jsx'
import {
  getAllResults,
  getBestScore,
  refreshDatabaseHistory,
} from '../utils/storage.js'
import { getDashboardStats, getMasteryStats } from '../utils/dashboardStats.js'
import { formatTime } from '../utils/helpers.js'
import { categories } from '../data/questionBank.js'
import { OPEN_TDB_CATEGORIES } from '../services/triviaApi.js'
import Tabs from '../components/common/Tabs.jsx'
import StatCard from '../components/StatCard.jsx'
import Breadcrumbs from '../components/common/Breadcrumbs.jsx'
import {
  Trophy,
  Target,
  Flame,
  Clock,
  Sparkles,
  ArrowRight,
  Brain,
  RefreshCw,
  CloudCheck,
} from '../components/icons/Icons.jsx'

// Shopping Bag / Cart icon
function ShoppingBagIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  )
}

function PlusCircleIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  )
}

function GlobeIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  )
}

/**
 * Mini Project: Interactive Analytics & Learning Dashboard
 * Backed by Supabase
 */
export default function DashboardScreen({ onStartCustomQuiz }) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { studyCart, customQuestions } = useQuizStore()
  const [resultsVersion, setResultsVersion] = useState(0)
  const [masterySource, setMasterySource] = useState('CURATED')

  const [isSyncing, setIsSyncing] = useState(false)

  useEffect(() => {
    const handleUpdate = () => setResultsVersion(v => v + 1)
    window.addEventListener('quizmaster-results-updated', handleUpdate)
    return () => window.removeEventListener('quizmaster-results-updated', handleUpdate)
  }, [])

  const refreshHistory = useCallback(async (silent = false) => {
    if (!user) return
    if (!silent) setIsSyncing(true)
    try {
      const res = await refreshDatabaseHistory(user)
      if (!silent) showToast(res.success ? 'Dashboard refreshed from Supabase.' : res.error, res.success ? 'success' : 'error')
    } finally { if (!silent) setIsSyncing(false) }
  }, [user, showToast])

  useEffect(() => {
    if (user) refreshDatabaseHistory(user)
  }, [user])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const results = useMemo(() => getAllResults(user?.id), [user, resultsVersion])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const overallBest = useMemo(() => getBestScore(null, user?.id), [user, resultsVersion])

  // Aggregate Metrics
  const analytics = useMemo(() => getDashboardStats(results), [results])
  const masteryStats = useMemo(() => getMasteryStats(results, masterySource), [results, masterySource])
  const masteryCategories = [
    ...(masterySource === 'CURATED' ? categories : OPEN_TDB_CATEGORIES.filter(cat => cat.id !== 'all')),
    { id: 'mixed', name: 'Mixed', icon: '🔀' },
  ]

  const rankTier = useMemo(() => {
    if (analytics.totalAttempts === 0) return { title: 'Apprentice', badge: '🌱', level: 'Novice' }
    if (analytics.avgScore >= 85 && analytics.totalAttempts >= 5)
      return { title: 'Grandmaster Scholar', badge: '👑', level: 'Master' }
    if (analytics.avgScore >= 70)
      return { title: 'Advanced Specialist', badge: '⚡', level: 'Senior' }
    if (analytics.avgScore >= 50)
      return { title: 'Skillful Challenger', badge: '🎯', level: 'Intermediate' }
    return { title: 'Dedicated Learner', badge: '📚', level: 'Junior' }
  }, [analytics])

  const handleLaunchCartQuiz = () => {
    if (studyCart.length === 0) return
    if (onStartCustomQuiz) {
      onStartCustomQuiz(studyCart)
    } else {
      navigate('/deck')
    }
  }


  return (
    <div className="qm-dashboard">
      <Breadcrumbs items={[{ label: 'Dashboard & Analytics' }]} />

      {/* Header Banner */}
      <header className="qm-dashboard__header">
        <div className="qm-dashboard__header-info">
          <div className="qm-dashboard__pill">
            <span className="pill-dot"></span>
            <span>{rankTier.badge} {rankTier.title} Level</span>
          </div>

          <h1 className="qm-dashboard__title">Scholar Performance Dashboard</h1>
          <p className="qm-dashboard__subtitle">
            Comprehensive real-time analytics, database-backed metrics, and targeted practice hub.
          </p>
        </div>

        <div className="qm-dashboard__header-actions">
          {user && (
            <button
              type="button"
              className="btn btn--secondary qm-btn-flex"
              onClick={() => refreshHistory(false)}
              disabled={isSyncing}
              title={'Refresh results from Supabase'}
            >
              <RefreshCw className={isSyncing ? 'spin' : ''} />
              <span>{isSyncing ? 'Refreshing…' : 'Refresh data'}</span>
            </button>
          )}

          <Link to="/setup" className="btn btn--primary qm-btn-flex">
            <Brain />
            <span>Launch Quiz</span>
          </Link>
          <Link to="/deck" className="btn btn--secondary qm-btn-flex">
            <ShoppingBagIcon />
            <span>Study Cart ({studyCart.length})</span>
          </Link>
        </div>
      </header>

      {/* Top 4 KPI Cards */}
      <section className="qm-dashboard__kpis" aria-label="Dashboard statistics">
        <StatCard icon={Flame} color="blue" label="Total Quizzes"
          value={analytics.totalAttempts} detail={`${analytics.totalQuestionsAnswered} Questions Solved`} />
        <StatCard icon={Target} color="green" label="Average Accuracy"
          value={`${analytics.avgAccuracy}%`} detail={`${analytics.totalCorrect} Correct Answers`} />
        <StatCard icon={Trophy} color="amber" label="Personal Best"
          value={`${analytics.bestScore}%`} detail={overallBest?.categoryName || 'No attempts yet'} />
        <StatCard icon={ShoppingBagIcon} color="purple" label="Study Deck & Cart"
          value={studyCart.length} detail={`${customQuestions.length} Custom Authored`} />
      </section>

      {/* Main Grid: Category Mastery & Quick Launch Hub */}
      <div className="qm-dashboard__grid">
        {/* Category Proficiency Progress */}
        <section className="qm-dashboard-card qm-dashboard__mastery">
          <div className="qm-dashboard-card__header">
            <div>
              <h2 className="qm-dashboard-card__title">Category Mastery Breakdown</h2>
              <p className="qm-dashboard-card__subtitle">
                Accuracy score trends based on your database-backed quiz sessions
              </p>
            </div>
            <Link to="/history" className="qm-dashboard-card__link">
              View Logs <ArrowRight />
            </Link>
          </div>

          <Tabs
            tabs={[{ id: 'CURATED', label: 'Curated' }, { id: 'OPENTDB', label: 'Axios / Live API' }]}
            activeTab={masterySource}
            onChange={setMasterySource}
          />
          <div className="qm-mastery-list" aria-live="polite">
            {masteryCategories.map((cat) => {
              const catStat = Object.hasOwn(masteryStats, cat.name) ? masteryStats[cat.name] : undefined
              const avg = catStat ? Math.round(catStat.totalScore / catStat.attempts) : 0
              const attempts = catStat ? catStat.attempts : 0

              return (
                <div key={cat.id} className="qm-mastery-item">
                  <div className="qm-mastery-item__header">
                    <span className="qm-mastery-item__icon">{cat.icon}</span>
                    <span className="qm-mastery-item__name">{cat.name}</span>
                    <span className="qm-mastery-item__attempts">
                      {attempts > 0 ? `${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}` : 'Not attempted'}
                    </span>
                    <span className="qm-mastery-item__score">{avg}%</span>
                  </div>
                  <div className="qm-mastery-bar-bg">
                    <div
                      className="qm-mastery-bar-fill"
                      style={{
                        width: `${avg}%`,
                        backgroundColor: cat.color || 'var(--color-primary)',
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Quick Launch & Study Cart Hub */}
        <div className="qm-dashboard__side-col">
          {/* Study Cart Quick Practice Card */}
          <div className="qm-dashboard-card qm-study-card-highlight">
            <div className="qm-study-card__badge">
              <ShoppingBagIcon />
              <span>Targeted Practice</span>
            </div>
            <h3 className="qm-study-card__title">Tricky Questions Study Cart</h3>
            <p className="qm-study-card__text">
              You currently have <strong>{studyCart.length}</strong> tricky question(s) saved in your
              cart. Test yourself on these specific questions to cement your mastery.
            </p>
            <div className="qm-study-card__actions">
              <button
                type="button"
                className="btn btn--primary qm-btn-flex"
                onClick={handleLaunchCartQuiz}
                disabled={studyCart.length === 0}
              >
                <Sparkles />
                <span>Practice Cart Questions</span>
              </button>
              <Link to="/deck" className="btn btn--outline qm-btn-flex">
                <span>Manage Cart & Decks</span>
              </Link>
            </div>
          </div>

          {/* Interactive Feature Hub */}
          <div className="qm-dashboard-card">
            <h3 className="qm-dashboard-card__title">Explore Special Modules</h3>
            <div className="qm-feature-list">
              <Link to="/deck" className="qm-feature-item">
                <div className="qm-feature-item__icon qm-feature-item__icon--teal">
                  <PlusCircleIcon />
                </div>
                <div className="qm-feature-item__info">
                  <span className="qm-feature-item__title">Custom Question Studio (CRUD)</span>
                  <span className="qm-feature-item__desc">
                    Author, edit, and organize your own custom question bank
                  </span>
                </div>
                <ArrowRight className="qm-feature-item__arrow" />
              </Link>


              <Link to="/setup" className="qm-feature-item">
                <div className="qm-feature-item__icon qm-feature-item__icon--indigo">
                  <GlobeIcon />
                </div>
                <div className="qm-feature-item__info">
                  <span className="qm-feature-item__title">Live Open Trivia API (Axios)</span>
                  <span className="qm-feature-item__desc">
                    Connect directly to third-party REST API for infinite live questions
                  </span>
                </div>
                <ArrowRight className="qm-feature-item__arrow" />
              </Link>

              <Link to="/history" className="qm-feature-item">
                <div className="qm-feature-item__icon qm-feature-item__icon--amber">
                  <Clock />
                </div>
                <div className="qm-feature-item__info">
                  <span className="qm-feature-item__title">Attempt Log & Records</span>
                  <span className="qm-feature-item__desc">
                    Filter, sort, search, and review your historical quizzes
                  </span>
                </div>
                <ArrowRight className="qm-feature-item__arrow" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Attempts Row */}
      <section className="qm-dashboard-card qm-dashboard__recent">
        <div className="qm-dashboard-card__header">
          <div>
            <h2 className="qm-dashboard-card__title">Recent Quiz Attempts</h2>
            <p className="qm-dashboard-card__subtitle">
              Your latest recorded performance sessions synced across devices
            </p>
          </div>
          <Link to="/history" className="qm-dashboard-card__link">
            See All History <ArrowRight />
          </Link>
        </div>

        {results.length === 0 ? (
          <div className="qm-dashboard__empty">
            <p>No attempts recorded yet. Start your first challenge to see your scores here.</p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
              <Link to="/setup" className="btn btn--primary">
                Start Challenge
              </Link>
              {user && (
                <button
                  type="button"
                  className="btn btn--secondary qm-btn-flex"
                  onClick={() => refreshHistory(false)}
                  disabled={isSyncing}
                >
                  <RefreshCw className={isSyncing ? 'spin' : ''} />
                  <span>Refresh History</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="qm-recent-grid">
            {results.slice(0, 4).map((r, i) => (
              <div key={r.id || i} className="qm-recent-item">
                <div className="qm-recent-item__top">
                  <span className="qm-recent-item__cat">{r.categoryName}</span>
                  <div className="qm-recent-item__top-right">
                    {r.isSynced && (
                      <span className="qm-cloud-tag" title={'Stored in Supabase'}>
                        <CloudCheck className="qm-cloud-tag__icon" />
                        <span>Supabase</span>
                      </span>
                    )}
                    <span className="qm-recent-item__score-badge">{r.percentage}%</span>
                  </div>
                </div>
                <div className="qm-recent-item__meta">
                  <span>{r.correct}/{r.total} Correct</span>
                  <span>•</span>
                  <span>{formatTime(r.time)}</span>
                </div>
                <span className="qm-recent-item__date">
                  {new Date(r.date).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  )
}
