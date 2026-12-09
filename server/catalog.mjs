import { createHash, randomUUID } from 'node:crypto'
import { categories, questionBank } from '../src/data/questionBank.js'
import { all, eq, first, insert, patch } from './db.mjs'
import { check, string } from './validate.mjs'

const curated = new Map(questionBank.map(question => [String(question.id), question]))
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const owner = learner_id => ({ learner_id: eq(learner_id) })

export function categoryLabel(input) {
  if (['all', 'mixed', ''].includes(input?.toLowerCase() || '')) return 'Mixed'
  return categories.find(({ id, name }) => id === input || name.toLowerCase() === input.toLowerCase())?.name ?? input
}

export function normalize(question, source) {
  check(question && typeof question === 'object', 'A question is missing.')
  check(Array.isArray(question.options) && question.options.length >= 2 && question.options.length <= 6, 'Each question needs two to six options.')
  const options = question.options.map((option, index) => ({
    opt: string(typeof option === 'string' ? option : option?.opt, 250, 'option text'),
    isCorrect: typeof option === 'string' ? index === question.correctIndex : option?.isCorrect === true,
  }))
  check(options.filter(option => option.isCorrect).length === 1, 'Each question needs exactly one correct option.')
  const difficulty = string(question.difficulty || 'medium', 8, 'difficulty').toLowerCase()
  check(['easy','medium','hard'].includes(difficulty), 'Invalid question difficulty.')
  return {
    question: string(question.question, 500, 'question text'),
    explanation: string(question.explanation || '', 1000, 'explanation', false),
    category: categoryLabel(string(question.category || 'Mixed', 80, 'question category')),
    difficulty, source, options,
  }
}

async function save(learner, item, public_id, catalog_key) {
  const [created] = await insert('qm_questions', { learner_id: learner, public_id, catalog_key, item },
    { on_conflict: 'learner_id,catalog_key' }, true)
  const row = created || await first('qm_questions', { ...owner(learner), catalog_key: eq(catalog_key) })
  check(row, 'Could not save this question.', 503)
  return row
}

export async function resolveQuestion(learner, input) {
  check(input && typeof input === 'object', 'A question is missing.')
  const publicId = string(String(input.id ?? ''), 120, 'question ID')
  if (input.dbId || input.isCustom) {
    const found = await first('qm_questions', { ...owner(learner), active: 'eq.true',
      ...(input.dbId ? { question_id: eq(input.dbId) } : { public_id: eq(publicId) }) })
    check(found, 'This question is no longer available for practice.', 404)
    return found
  }
  const reference = curated.get(publicId)
  check(reference || input.source === 'Open Trivia Database API', 'Unrecognized question source.')
  const item = normalize(reference || input, reference ? 'CURATED' : 'OPENTDB')
  item.options.sort((a,b) => a.opt.localeCompare(b.opt) || Number(a.isCorrect) - Number(b.isCorrect))
  return save(learner, item, publicId, hash([item, reference ? publicId : null]))
}

function present(row) {
  const { item } = row
  return {
    id: row.public_id, dbId: row.question_id, question: item.question,
    category: categories.find(({ name }) => name === item.category)?.id ?? item.category,
    difficulty: item.difficulty, explanation: item.explanation,
    isCustom: item.source === 'CUSTOM',
    source: item.source === 'OPENTDB' ? 'Open Trivia Database API' : undefined,
    options: item.options,
  }
}

export async function deck(learner) {
  const rows = await all('qm_questions', { ...owner(learner), active: 'eq.true',
    or: '(bookmarked.eq.true,source_type.eq.CUSTOM)', order: 'question_id.desc' })
  return {
    studyCart: rows.filter(row => row.bookmarked).sort((a,b) => new Date(b.saved_at) - new Date(a.saved_at)).map(present),
    customQuestions: rows.filter(row => row.item.source === 'CUSTOM').map(present),
  }
}

export async function bookmark(learner, input) {
  const row = await resolveQuestion(learner, input)
  if (!row.bookmarked) await patch('qm_questions', { ...owner(learner), question_id: eq(row.question_id), active: 'eq.true' },
    { bookmarked: true, saved_at: new Date().toISOString() })
  return deck(learner)
}

export async function removeBookmark(learner, publicId) {
  await patch('qm_questions', { ...owner(learner), bookmarked: 'eq.true', ...(publicId ? { public_id: eq(publicId) } : {}) },
    { bookmarked: false, saved_at: null })
  return deck(learner)
}

export async function customQuestion(learner, action, publicId, body) {
  if (action === 'POST') {
    const item = normalize(body, 'CUSTOM')
    await save(learner, item, 'custom-' + randomUUID(), hash(randomUUID()))
  } else {
    const filters = { ...owner(learner), public_id: eq(publicId), active: 'eq.true', 'source_type': 'eq.CUSTOM' }
    const updated = await patch('qm_questions', filters, action === 'DELETE'
      ? { active: false, bookmarked: false, saved_at: null }
      : { item: normalize(body, 'CUSTOM') })
    check(updated.length, 'Question not found.', 404)
  }
  return deck(learner)
}
