import { all, eq, first, insert, patch, remove } from './db.mjs'
import { categoryLabel, resolveQuestion } from './catalog.mjs'
import { check, integer, string } from './validate.mjs'

const modes = new Set(['CURATED', 'ONLINE', 'CART', 'CUSTOM', 'RETRY'])
const owner = learner_id => ({ learner_id: eq(learner_id) })
export function runId(value) {
  check(typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value), 'Invalid attempt ID.')
  return value
}
const attemptFilter = (learner,id) => ({ ...owner(learner), run_id: eq(runId(id)) })

function mapping(snapshot) {
  return snapshot.map(({ questionId, optionNos }) => ({ questionId, optionNos }))
}

export async function startAttempt(learner, body) {
  const id = runId(body.id)
  const title = string(body.title, 120, 'quiz title')
  const category = categoryLabel(string(body.category, 80, 'quiz category'))
  const difficulty = string(body.difficulty || 'mixed', 8, 'difficulty')
  check(modes.has(body.mode), 'Invalid quiz mode.')
  check(Array.isArray(body.questions) && body.questions.length > 0 && body.questions.length <= 200, 'Use 1-200 questions per quiz.')
  const snapshot = []
  // Immutable options are stored with each attempt so later edits cannot change old scores.
  for (let i = 0; i < body.questions.length; i += 10) {
    const batch = await Promise.all(body.questions.slice(i, i + 10).map(async input => {
      check(Array.isArray(input?.options), 'Missing display options.')
      const stored = await resolveQuestion(learner, input)
      const unmatched = stored.item.options.map((option, index) => ({ ...option, index }))
      check(unmatched.length === input.options.length, 'A question has changed. Start a fresh quiz.', 409)
      const optionNos = input.options.map(option => {
        const label = string(option?.opt, 250, 'display option')
        const match = unmatched.findIndex(candidate => candidate.opt === label && candidate.isCorrect === option.isCorrect)
        check(match >= 0, 'A question has changed. Start a fresh quiz.', 409)
        return unmatched.splice(match, 1)[0].index + 1
      })
      return { questionId: stored.question_id, optionNos, correctOption: stored.item.options.findIndex(option => option.isCorrect) + 1,
        source: stored.item.source }
    }))
    snapshot.push(...batch)
  }
  check(new Set(snapshot.map(q => q.questionId)).size === snapshot.length, 'This selection contains the same question twice.')
  const [created] = await insert('qm_attempts', { learner_id: learner, run_id: id,
    category_name: ['CART','CUSTOM','RETRY'].includes(body.mode) ? title : category, difficulty, snapshot },
    { on_conflict: 'learner_id,run_id' }, true)
  const row = created || await first('qm_attempts', attemptFilter(learner,id))
  check(row && JSON.stringify(mapping(row.snapshot)) === JSON.stringify(mapping(snapshot)),
    'This attempt was already started with a different quiz.', 409)
  check(row.status === 'OPEN', 'This quiz has already ended.', 409)
  return { id, questions: mapping(row.snapshot) }
}

export function grade(snapshot, answers, elapsed) {
  const seen = new Set()
  let correct = 0
  for (const answer of answers) {
    const questionId = integer(answer?.questionId, 1, 2147483647, 'question ID')
    const option = integer(answer.optionNo, 1, 6, 'option')
    integer(answer.secondsUsed, 0, 20, 'question time')
    integer(answer.offset, 0, Math.max(0, elapsed), 'answer timestamp')
    const question = snapshot.find(q => q.questionId === questionId)
    check(question && question.optionNos.includes(option), 'An option does not belong to an assigned question.')
    check(!seen.has(questionId), 'A question has more than one answer.')
    seen.add(questionId)
    if (option === question.correctOption) correct++
  }
  const total = snapshot.length
  return { correct, incorrect: seen.size - correct, skipped: total - seen.size, total,
    percentage: Math.round(100 * correct / total), accuracy: seen.size ? Math.round(100 * correct / seen.size) : 0 }
}

// Older attempts did not store source metadata. Recover it from the learner's saved questions.
async function legacySources(learner, entries) {
  if (!entries.some(row => row.snapshot.some(question => !question.source))) return new Map()
  const questions = await all('qm_questions', { ...owner(learner),
    select: 'question_id,source_type', order: 'question_id.asc' })
  return new Map(questions.map(question => [question.question_id, question.source_type]))
}

function format(row, legacy) {
  const sources = [...new Set(row.snapshot.map(question => question.source || legacy.get(question.questionId)).filter(Boolean))]
  return { id: row.run_id, date: row.submitted_at, difficulty: row.difficulty,
    time: Math.max(0, Math.floor((new Date(row.submitted_at) - new Date(row.started_at)) / 1000)),
    categoryName: row.category_name, ...row.score, sources }
}

export async function history(learner) {
  const entries = await all('qm_attempts', { ...owner(learner), status: 'eq.SUBMITTED',
    select: 'run_id,submitted_at,started_at,difficulty,category_name,score,snapshot', order: 'submitted_at.desc,run_id.asc' })
  const legacy = await legacySources(learner, entries)
  return entries.map(row => format(row, legacy))
}

export async function finishAttempt(learner, id, body) {
  check(Array.isArray(body.answers) && body.answers.length <= 200, 'Invalid attempt answers.')
  const filters = attemptFilter(learner,id)
  let attempt = await first('qm_attempts', filters)
  check(attempt, 'Attempt not found.', 404)
  check(attempt.status !== 'ABANDONED', 'This attempt was abandoned.', 409)
  if (attempt.status === 'OPEN') {
    const now = new Date()
    const elapsed = Math.max(0, Math.floor((now - new Date(attempt.started_at)) / 1000))
    const score = grade(attempt.snapshot, body.answers, elapsed)
    const [updated] = await patch('qm_attempts', { ...filters, status: 'eq.OPEN' },
      { status: 'SUBMITTED', submitted_at: now.toISOString(), score, answers: body.answers })
    attempt = updated || await first('qm_attempts', filters)
  }
  check(attempt?.status === 'SUBMITTED', 'This attempt has ended.', 409)
  return format(attempt, await legacySources(learner, [attempt]))
}

export async function abandon(learner, id) {
  await patch('qm_attempts', { ...attemptFilter(learner,id), status: 'eq.OPEN' }, { status: 'ABANDONED' })
}
export async function removeHistory(learner, id) {
  await remove('qm_attempts', { ...owner(learner), status: 'eq.SUBMITTED', ...(id ? { run_id: eq(runId(id)) } : {}) })
  return history(learner)
}
