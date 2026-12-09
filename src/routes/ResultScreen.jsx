import { useState, useMemo, useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'
import ResultSummary from '../components/ResultSummary.jsx'
import ReviewList from '../components/ReviewList.jsx'
import Breadcrumbs from '../components/common/Breadcrumbs.jsx'
import { RotateCcw, Home, Trophy, HistoryIcon, RefreshCw } from '../components/icons/Icons.jsx'
import { categories } from '../data/questionBank.js'
import { useQuizStore } from '../store/useQuizStore.js'
import { useToast } from '../context/ToastContext.jsx'

function ShoppingBagIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  )
}

export default function ResultScreen({ result, config, onRestart, onHome, onRetryWrong, onViewHistory }) {
  const { addToCart, isInCart } = useQuizStore()
  const { showToast } = useToast()
  const [showReview, setShowReview] = useState(false)
  const savedEntry = result?.savedResult
  const savedRef = useRef(null)

  const { correctCount, skippedCount, percentage, accuracy } = useMemo(() => {
    if (!result || !result.questions || !result.answers) {
      return { correctCount: 0, incorrectCount: 0, skippedCount: 0, percentage: 0, accuracy: 0 }
    }

    let correct = 0
    let skipped = 0
    let incorrect = 0

    result.questions.forEach((q, i) => {
      const ans = result.answers[i]
      if (ans === undefined || ans === null) {
        skipped += 1
      } else if (q.options[ans]?.isCorrect) {
        correct += 1
      } else {
        incorrect += 1
      }
    })

    const total = result.questions.length
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0
    const acc = total - skipped > 0 ? Math.round((correct / (total - skipped)) * 100) : 0

    return { correctCount: correct, incorrectCount: incorrect, skippedCount: skipped, percentage: pct, accuracy: acc }
  }, [result])

  const categoryName = useMemo(() => {
    if (!result || !result.questions || result.questions.length === 0) return 'Mixed'

    const confCat = result.config?.category || config?.category
    if (confCat === 'all' || confCat === 'mixed' || confCat === 'Mixed') {
      return 'Mixed'
    }

    // If questions span across multiple different categories, it is a mixed attempt
    const distinctCats = new Set(result.questions.map((q) => q.category).filter(Boolean))
    if (distinctCats.size > 1) {
      return 'Mixed'
    }

    // If explicit config category is set to a specific category
    if (confCat && confCat !== 'all') {
      const matched = categories.find(
        (c) => c.id === confCat || c.name.toLowerCase() === confCat.toLowerCase()
      )
      if (matched) return matched.name
      if (confCat === 'online-api') return 'Live Trivia API'
      return confCat
    }

    // Fallback to single category from question 0
    const cat = categories.find((c) => c.id === result.questions[0]?.category)
    return cat ? cat.name : result.questions[0]?.category || 'Mixed'
  }, [result, config])

  const wrongQuestions = useMemo(() => {
    if (!result || !result.questions || !result.answers) return []
    return result.questions.filter((q, i) => {
      const ans = result.answers[i]
      return ans === undefined || ans === null || !q.options[ans]?.isCorrect
    })
  }, [result])

  useEffect(() => {
    if (result && savedRef.current !== result) {
      savedRef.current = result
      if (percentage >= 80) confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } })
    }
  }, [result, percentage])

  const handleAddAllWrongToCart = async () => {
    const missing = wrongQuestions.filter((question) => !isInCart(question.id))
    if (!missing.length) {
      showToast('All missed questions are already in your Study Cart!', 'info')
      return
    }
    let addedCount = 0
    for (const q of missing) {
      if (await addToCart(q)) addedCount++
    }
    if (addedCount) showToast(`Added ${addedCount} tricky question(s) to your Study Cart!`, 'success')
  }

  if (!result) {
    return (
      <div className="result-screen">
        <div className="result-screen__empty">
          <p>No quiz results to show.</p>
          <button className="btn btn--primary" onClick={onHome}>
            Back to Start
          </button>
        </div>
      </div>
    )
  }

  const isPersonalBest = savedEntry?.isPersonalBest

  return (
    <div className="result-screen">
      <Breadcrumbs items={[{ label: 'Quiz Result' }]} />

      <div className="result-screen__header">
        <Trophy className={`result-screen__trophy ${isPersonalBest ? 'result-screen__trophy--pb' : ''}`} />
        <h2 className="result-screen__title">Quiz Complete!</h2>
        <p className="result-screen__category">{categoryName} • {result.questions.length} Questions</p>
      </div>

      <ResultSummary
        correct={correctCount}
        total={result.questions.length}
        percentage={percentage}
        accuracy={accuracy}
        skipped={skippedCount}
        totalTime={result.totalTime}
        isPersonalBest={isPersonalBest}
      />

      <div className="result-screen__actions">
        {wrongQuestions.length > 0 && (
          <>
            <button
              className="btn btn--accent qm-btn-flex"
              onClick={() => onRetryWrong(wrongQuestions)}
              title="Retry only the questions you got wrong or skipped"
            >
              <RefreshCw />
              <span>Retry Missed ({wrongQuestions.length})</span>
            </button>

            <button
              className="btn btn--secondary qm-btn-flex"
              onClick={handleAddAllWrongToCart}
              title="Save all missed questions into your Study Cart for later practice"
            >
              <ShoppingBagIcon />
              <span>Save Missed to Cart ({wrongQuestions.length})</span>
            </button>
          </>
        )}

        <button className="btn btn--primary" onClick={() => setShowReview(!showReview)}>
          {showReview ? 'Hide Review' : 'Review Answers'}
        </button>

        <button className="btn btn--secondary qm-btn-flex" onClick={onRestart}>
          <RotateCcw />
          <span>Play Again</span>
        </button>

        <button className="btn btn--ghost qm-btn-flex" onClick={onViewHistory}>
          <HistoryIcon />
          <span>Attempt History</span>
        </button>

        <button className="btn btn--ghost qm-btn-flex" onClick={onHome}>
          <Home />
          <span>Home</span>
        </button>
      </div>

      {showReview && (
        <ReviewList
          questions={result.questions}
          answers={result.answers}
          markedForReview={result.markedForReview}
        />
      )}
    </div>
  )
}
