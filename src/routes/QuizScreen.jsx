import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuestionBank } from '../hooks/useQuestionBank.js'
import { useDatabaseAttempt } from '../hooks/useDatabaseAttempt.js'
import { databaseEnabled } from '../lib/databaseApi.js'
import { useQuizTimer } from '../hooks/useQuizTimer.js'
import QuestionCard from '../components/QuestionCard.jsx'
import QuestionPalette from '../components/QuestionPalette.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import Timer from '../components/Timer.jsx'
import { ArrowRight, ArrowLeft, SkipForward, Flag, Clock } from '../components/icons/Icons.jsx'
import Modal from '../components/common/Modal.jsx'
import { useQuizStore } from '../store/useQuizStore.js'
import { useToast } from '../context/ToastContext.jsx'

const TIME_PER_QUESTION = 20

function ShoppingBagIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  )
}

export default function QuizScreen({ config, onFinish }) {
  const questions = useQuestionBank(config)
  const { ready, error: startError, retryStart, offset, submit } = useDatabaseAttempt(questions, config)
  const { addToCart, removeFromCart, isInCart } = useQuizStore()
  const { showToast } = useToast()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [markedForReview, setMarkedForReview] = useState({})
  const [showResult, setShowResult] = useState(false)
  const [totalTime, setTotalTime] = useState(0)
  const [autoAdvance, setAutoAdvance] = useState(true)
  const [timeoutNotice, setTimeoutNotice] = useState(false)
  const [showPalette, setShowPalette] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [finishError, setFinishError] = useState(null)
  const submittingRef = useRef(false)
  const timings = useRef([])
  const autoAdvanceTimeoutRef = useRef(null)

  const handleFinishQuiz = useCallback(async () => {
    if (submittingRef.current || !ready) return
    submittingRef.current = true
    setSubmitting(true)
    setFinishError(null)
    const finalAnswers = questions.map((_, i) => (answers[i] !== undefined ? answers[i] : null))
    let savedResult
    try {
      if (databaseEnabled) savedResult = await submit(finalAnswers, timings.current)
    } catch (error) {
      setFinishError(error.message)
      submittingRef.current = false
      setSubmitting(false)
      return
    }
    onFinish({
      savedResult,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      questions,
      answers: finalAnswers,
      markedForReview,
      totalTime,
      config,
    })
  }, [questions, answers, markedForReview, totalTime, config, onFinish, ready, submit])

  const goToNext = useCallback(() => {
    setTimeoutNotice(false)
    if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1
      setCurrentIndex(nextIdx)
      setShowResult(answers[nextIdx] !== undefined && answers[nextIdx] !== null)
    } else {
      handleFinishQuiz()
    }
  }, [currentIndex, questions.length, answers, handleFinishQuiz])

  const handleTimeout = useCallback(() => {
    if (!showResult) {
      // Record answer as null (timed out / skipped) if not answered yet
      setAnswers((prev) => {
        const next = [...prev]
        if (next[currentIndex] === undefined) {
          next[currentIndex] = null
        }
        return next
      })
      setShowResult(true)

      if (autoAdvance) {
        setTimeoutNotice(true)
        if (autoAdvanceTimeoutRef.current) clearTimeout(autoAdvanceTimeoutRef.current)
        autoAdvanceTimeoutRef.current = setTimeout(() => {
          goToNext()
        }, 1200)
      }
    }
  }, [showResult, currentIndex, autoAdvance, goToNext])

  const isTimerRunning = ready && !submitting && !finishError && !showResult && !timeoutNotice && !confirmSubmit && questions.length > 0 && currentIndex < questions.length
  const { timeLeft, reset } = useQuizTimer(TIME_PER_QUESTION, handleTimeout, isTimerRunning)

  useEffect(() => {
    if (questions.length > 0 && currentIndex < questions.length) {
      if (ready) reset()
    }
    return () => {
      if (autoAdvanceTimeoutRef.current) clearTimeout(autoAdvanceTimeoutRef.current)
    }
  }, [currentIndex, questions.length, ready, reset])


  useEffect(() => {
    if (ready && questions.length > 0 && !submitting && !finishError) {
      const interval = setInterval(() => {
        setTotalTime((t) => t + 1)
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [questions.length, ready, submitting, finishError])

  if (questions.length === 0) {
    return (
      <div className="quiz-screen">
        <div className="quiz-screen__empty">
          <p>No questions match your selection. Try a different combination.</p>
          <button className="btn btn--primary" onClick={() => onFinish(null)}>
            Back to Start
          </button>
        </div>
      </div>
    )
  }

  if (!ready || submitting || finishError) {
    return (
      <div className="quiz-screen">
        <div className="quiz-screen__empty" role="status">
          <p>{startError || finishError || (submitting ? 'Saving your attempt…' : 'Starting your quiz…')}</p>
          {startError && <button className="btn btn--primary" onClick={retryStart}>Retry start</button>}
          {finishError && <button className="btn btn--primary" onClick={handleFinishQuiz}>Retry submission</button>}
          {startError && <button className="btn btn--secondary" onClick={() => onFinish(null)}>Back to start</button>}
        </div>
      </div>
    )
  }

  const question = questions[currentIndex]
  if (!question) return null
  const selectedOption = answers[currentIndex] !== undefined ? answers[currentIndex] : null

  const isMarked = !!markedForReview[currentIndex]

  const handleSelect = (index) => {
    if (timeLeft <= 0 || (showResult && answers[currentIndex] != null)) return
    timings.current[currentIndex] = { secondsUsed: TIME_PER_QUESTION - timeLeft, offset: offset() }
    setAnswers((prev) => {
      const next = [...prev]
      next[currentIndex] = index
      return next
    })
    setShowResult(true)
  }

  const handlePrev = () => {
    if (autoAdvanceTimeoutRef.current) clearTimeout(autoAdvanceTimeoutRef.current)
    setTimeoutNotice(false)
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1
      setCurrentIndex(prevIdx)
      setShowResult(answers[prevIdx] !== undefined && answers[prevIdx] !== null)
    }
  }

  const handleSkip = () => {
    if (autoAdvanceTimeoutRef.current) clearTimeout(autoAdvanceTimeoutRef.current)
    setTimeoutNotice(false)
    setAnswers((prev) => {
      const next = [...prev]
      if (next[currentIndex] === undefined) {
        next[currentIndex] = null
      }
      return next
    })
    goToNext()
  }

  const handleToggleMark = () => {
    setMarkedForReview((prev) => ({
      ...prev,
      [currentIndex]: !prev[currentIndex],
    }))
  }

  const handleJumpToQuestion = (index) => {
    if (autoAdvanceTimeoutRef.current) clearTimeout(autoAdvanceTimeoutRef.current)
    setTimeoutNotice(false)
    setCurrentIndex(index)
    setShowResult(answers[index] !== undefined && answers[index] !== null)
  }

  const isCorrect = showResult && selectedOption !== null && question.options[selectedOption]?.isCorrect
  const unansweredCount = questions.filter((_, i) => answers[i] === undefined || answers[i] === null).length
  const markedCount = Object.values(markedForReview).filter(Boolean).length
  const answeredCount = questions.length - unansweredCount

  return (
    <div className="quiz-screen">
      <header className="quiz-screen__header">
        <div className="quiz-screen__header-meta">
          <div className="quiz-screen__category-badge">
            <span className="badge-dot" />
            <span className="badge-cat-name">
              {config?.category === 'all'
                ? 'Mixed'
                : question.category || config?.category || 'Quiz'}
            </span>
            <span className="badge-sep">•</span>
            <span className="badge-diff">{question.difficulty || config.difficulty || 'Medium'}</span>
          </div>
          <div className="quiz-screen__counter">
            Question <strong>{currentIndex + 1}</strong> of <strong>{questions.length}</strong>
          </div>
        </div>

        <div className="quiz-screen__header-progress">
          <ProgressBar current={currentIndex} total={questions.length} />
        </div>

        <div className="quiz-screen__header-timer">
          <Timer timeLeft={timeLeft} duration={TIME_PER_QUESTION} />
        </div>
      </header>

      {timeoutNotice && (
        <div className="quiz-screen__timeout-toast">
          <Clock className="toast-icon" />
          <span>Time's up! Auto-advancing to next question...</span>
        </div>
      )}

      <div className="quiz-screen__mobile-toolbar">
        <button
          type="button"
          className={`quiz-screen__palette-toggle ${showPalette ? 'quiz-screen__palette-toggle--active' : ''}`}
          onClick={() => setShowPalette(!showPalette)}
        >
          <span>Question Grid ({currentIndex + 1}/{questions.length})</span>
          {markedCount > 0 && <span className="badge badge--amber">{markedCount} marked</span>}
        </button>

        <label className="quiz-screen__autoadvance-toggle" title="Auto advance to next question when timer runs out">
          <input
            type="checkbox"
            checked={autoAdvance}
            onChange={(e) => setAutoAdvance(e.target.checked)}
          />
          <span>Auto-advance</span>
        </label>
      </div>

      <div className="quiz-screen__layout">
        <main className="quiz-screen__main">
          <QuestionCard
            question={question}
            selectedOption={selectedOption}
            showResult={showResult}
            onSelect={handleSelect}
            isMarked={isMarked}
            onToggleMark={handleToggleMark}
          />

          {showResult && (
            <div className="quiz-screen__feedback">
              <p className={`quiz-screen__feedback-text ${isCorrect ? 'quiz-screen__feedback-text--correct' : 'quiz-screen__feedback-text--wrong'}`}>
                {isCorrect ? 'Correct!' : selectedOption === null ? "Time's up!" : 'Not quite!'}
              </p>
              {question.explanation && (
                <div className="quiz-screen__explanation-box">
                  <span className="quiz-screen__explanation-label">Explanation:</span>
                  <p className="quiz-screen__explanation">{question.explanation}</p>
                </div>
              )}
            </div>
          )}

          <div className="quiz-screen__nav-bar">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={handlePrev}
              disabled={currentIndex === 0}
            >
              <ArrowLeft /> Prev
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={handleSkip}
            >
              <SkipForward /> Skip
            </button>

            {currentIndex + 1 < questions.length ? (
              <button type="button" className="btn btn--primary" onClick={goToNext}>
                Next <ArrowRight />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--success"
                onClick={() => (unansweredCount > 0 ? setConfirmSubmit(true) : handleFinishQuiz())}
              >
                Submit Quiz
              </button>
            )}
          </div>
        </main>

        <aside className={`quiz-screen__sidebar ${showPalette ? 'quiz-screen__sidebar--visible' : ''}`}>
          <div className="quiz-screen__sidebar-card">
            <div className="quiz-sidebar-stats">
              <div className="sidebar-stat-chip sidebar-stat-chip--answered">
                <span className="sidebar-stat-val">{answeredCount}</span>
                <span className="sidebar-stat-lbl">Answered</span>
              </div>
              <div className="sidebar-stat-chip sidebar-stat-chip--marked">
                <span className="sidebar-stat-val">{markedCount}</span>
                <span className="sidebar-stat-lbl">Flagged</span>
              </div>
              <div className="sidebar-stat-chip sidebar-stat-chip--unanswered">
                <span className="sidebar-stat-val">{unansweredCount}</span>
                <span className="sidebar-stat-lbl">Pending</span>
              </div>
            </div>

            <QuestionPalette
              total={questions.length}
              currentIndex={currentIndex}
              answers={answers}
              markedForReview={markedForReview}
              onSelectQuestion={handleJumpToQuestion}
            />

            <div className="quiz-sidebar-actions">
              <button
                type="button"
                className={`sidebar-flag-btn ${isMarked ? 'sidebar-flag-btn--active' : ''}`}
                onClick={handleToggleMark}
              >
                <Flag filled={isMarked} />
                <span>{isMarked ? 'Question Flagged' : 'Flag for Review'}</span>
              </button>

              <button
                type="button"
                className={`sidebar-flag-btn ${isInCart(question.id) ? 'sidebar-flag-btn--active' : ''}`}
                onClick={async () => {
                  if (isInCart(question.id)) {
                    if (!await removeFromCart(question.id)) return
                    showToast('Question removed from Study Cart', 'info')
                  } else {
                    if (!await addToCart(question)) return
                    showToast('Question saved to Study Cart!', 'success')
                  }
                }}
              >
                <ShoppingBagIcon />
                <span>{isInCart(question.id) ? 'In Study Cart ✓' : 'Save to Study Cart'}</span>
              </button>

              <label className="sidebar-autoadvance-toggle" title="Auto advance to next question when timer runs out">
                <input
                  type="checkbox"
                  checked={autoAdvance}
                  onChange={(e) => setAutoAdvance(e.target.checked)}
                />
                <span>Auto-advance on timeout</span>
              </label>

              <button
                type="button"
                className="sidebar-submit-btn"
                onClick={() => (unansweredCount > 0 ? setConfirmSubmit(true) : handleFinishQuiz())}
              >
                Finish Quiz Early
              </button>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        isOpen={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        title="Submit Quiz Early?"
        subtitle={
          unansweredCount > 0
            ? `You still have ${unansweredCount} unanswered question(s). Are you sure you want to finalize now?`
            : 'Are you ready to calculate your final score and review answers?'
        }
        maxWidth="sm"
        footer={
          <div className="qm-modal-actions">
            <button className="btn btn--secondary" onClick={() => setConfirmSubmit(false)}>
              Continue Quiz
            </button>
            <button className="btn btn--primary" onClick={handleFinishQuiz}>
              Submit Now
            </button>
          </div>
        }
      >
        <p style={{ color: 'var(--color-text-muted)' }}>
          {unansweredCount > 0
            ? 'Any unanswered questions will be marked as skipped and will affect your accuracy score.'
            : 'Your progress will be saved to your personal history record.'}
        </p>
      </Modal>
    </div>
  )
}