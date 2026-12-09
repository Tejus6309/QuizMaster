import { useEffect, useRef, useState } from 'react'
import { databaseRequest, databaseEnabled } from '../lib/databaseApi.js'
import { categories } from '../data/questionBank.js'

export function useDatabaseAttempt(questions, config) {
  const id = useRef(null)
  const started = useRef(null)
  const abandoned = useRef(null)
  const submitted = useRef(false)
  const [attempt, setAttempt] = useState(null)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!databaseEnabled || !questions.length) return
    clearTimeout(abandoned.current)
    id.current ||= crypto.randomUUID()
    const currentId = id.current
    const titles = new Set(questions.map((question) => question.category))
    const selected = categories.find((category) => category.id === config.category)
    const mode = config.quizMode || (config.category === 'online-api' ? 'ONLINE' : 'CURATED')
    const category = config.category === 'all' || (mode === 'ONLINE' && config.apiCategory === 'all') || titles.size > 1
      ? 'Mixed' : selected?.name || questions[0].category || 'Mixed'

    let active = true
    const pending = databaseRequest('/attempts', 'POST', {
      id: currentId, questions, mode, category, difficulty: config.difficulty || 'mixed',
      title: ['CART', 'CUSTOM', 'RETRY'].includes(mode) ? config.category || 'Practice' : category,
    })

    pending.then((data) => {
      if (active) {
        started.current = performance.now()
        setAttempt(data)
        setError(null)
      }
    }).catch((failure) => { if (active) setError(failure.message) })

    return () => {
      active = false
      abandoned.current = setTimeout(() => {
        pending.then(() => {
          if (!submitted.current) {
            return databaseRequest('/attempts/' + currentId + '/abandon', 'POST', undefined, { keepalive: true })
          }
        }).catch(() => {})
      }, 150)
    }
  }, [config, questions, retry])

  function retryStart() {
    setError(null)
    setRetry((value) => value + 1)
  }

  function offset() {
    return started.current === null ? 0 : Math.floor((performance.now() - started.current) / 1000)
  }

  async function submit(answers, timings) {
    if (!attempt) throw new Error('The quiz has not been saved yet. Try again.')
    const responses = answers.flatMap((choice, index) => {
      if (choice == null) return []
      const question = attempt.questions[index]
      return [{ questionId: question.questionId, optionNo: question.optionNos[choice], ...timings[index] }]
    })
    const result = await databaseRequest('/attempts/' + attempt.id + '/submit', 'POST', { answers: responses })
    submitted.current = true
    return result
  }

  return { ready: !databaseEnabled || Boolean(attempt), error, retryStart, offset, submit }
}
