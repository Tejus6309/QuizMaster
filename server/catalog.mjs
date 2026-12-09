import { createHash, randomUUID } from 'node:crypto'
import { categories, questionBank } from '../src/data/questionBank.js'
import { atomic, one, pool, rows } from './db.mjs'
import { check, string } from './validate.mjs'

const curated = new Map(questionBank.map((question) => [String(question.id), question]))
const difficultyValues = new Set(['EASY','MEDIUM','HARD'])
const hash = (input) => createHash('sha256').update(JSON.stringify(input)).digest('hex')

export function categoryLabel(input) {
  if (['all', 'mixed', ''].includes(input?.toLowerCase() || '')) return 'Mixed'
  return categories.find(({ id, name }) => id === input || name.toLowerCase() === input.toLowerCase())?.name ?? input
}

export async function categoryId(db, name) {
  const label = string(categoryLabel(name), 80, 'category')
  const result = await rows(db, 'INSERT INTO Category (category_name) VALUES (?) ON DUPLICATE KEY UPDATE category_id=LAST_INSERT_ID(category_id)', [label])
  return result.insertId
}

function normalize(question, source) {
  check(question && typeof question === 'object', 'A question is missing.')
  check(Array.isArray(question.options) && question.options.length >= 2 && question.options.length <= 6, 'Each question needs two to six options.')
  const options = question.options.map((option, index) => ({
    opt: string(typeof option === 'string' ? option : option?.opt, 250, 'option text'),
    isCorrect: typeof option === 'string' ? index === question.correctIndex : option?.isCorrect === true,
  }))
  check(options.filter(({ isCorrect }) => isCorrect).length === 1, 'Each question needs exactly one correct option.')
  const difficulty = string(question.difficulty || 'medium', 8, 'difficulty').toUpperCase()
  check(difficultyValues.has(difficulty), 'Invalid question difficulty.')
  const category = string(question.category || 'Mixed', 80, 'question category')
  return {
    question: string(question.question, 500, 'question text'),
    explanation: string(question.explanation || '', 1000, 'explanation', false),
    category: categoryLabel(category), difficulty, source, options,
  }
}

async function save(db, item, key, publicId, learner = null) {
  const existing = await one(db, 'SELECT question_id FROM Question WHERE catalog_key=? FOR UPDATE', [key])
  if (existing) return existing.question_id
  const category = await categoryId(db, item.category)
  const result = await rows(db, `INSERT INTO Question
    (category_id,prompt_text,explanation,source_type,owner_learner_id,difficulty,public_id,catalog_key)
    VALUES (?,?,?,?,?,?,?,?)`,
  [category, item.question, item.explanation, item.source, learner, item.difficulty, publicId, key])
  for (const [i, option] of item.options.entries()) {
    await rows(db, 'INSERT INTO Answer_Option VALUES (?,?,?,?)', [result.insertId, i + 1, option.opt, Number(option.isCorrect)])
  }
  return result.insertId
}

async function optionsFor(db, id) {
  return rows(db, 'SELECT option_no, option_text AS opt, is_correct AS isCorrect FROM Answer_Option WHERE question_id=? ORDER BY option_no', [id])
}

export async function resolveQuestion(db, learner, input) {
  check(input && typeof input === 'object', 'A question is missing.')
  const publicId = string(String(input.id ?? ''), 120, 'question ID')
  if (input.dbId || input.isCustom) {
    const found = input.dbId
      ? await one(db, 'SELECT * FROM Question WHERE question_id=? AND is_active AND (owner_learner_id IS NULL OR owner_learner_id=?)', [input.dbId, learner])
      : await one(db, 'SELECT * FROM Question WHERE public_id=? AND owner_learner_id=? AND is_active', [publicId, learner])
    check(found, 'This question is no longer available for practice.', 404)
    return { id: found.question_id, options: await optionsFor(db, found.question_id) }
  }
  const reference = curated.get(publicId)
  check(reference || input.source === 'Open Trivia Database API', 'Unrecognized question source.')
  const item = normalize(reference || input, reference ? 'CURATED' : 'OPENTDB')
  item.options.sort((a, b) => a.opt.localeCompare(b.opt) || Number(a.isCorrect) - Number(b.isCorrect))
  const key = hash([item, reference ? publicId : null])
  const id = await save(db, item, key, publicId)
  return { id, options: await optionsFor(db, id) }
}

function present(data) {
  const questions = new Map()
  for (const row of data) {
    if (!questions.has(row.question_id)) {
      const category = categories.find(({ name }) => name === row.category_name)?.id ?? row.category_name
      questions.set(row.question_id, {
        id: row.public_id, dbId: row.question_id, question: row.prompt_text,
        category, difficulty: row.difficulty.toLowerCase(), explanation: row.explanation,
        isCustom: row.source_type === 'CUSTOM',
        source: row.source_type === 'OPENTDB' ? 'Open Trivia Database API' : undefined,
        options: [],
      })
    }
    questions.get(row.question_id).options.push({ opt: row.option_text, isCorrect: Boolean(row.is_correct) })
  }
  return [...questions.values()]
}

export async function deck(learner) {
  const fields = 'SELECT q.*, c.category_name, o.option_text, o.is_correct'
  const joins = 'JOIN Category c USING (category_id) JOIN Answer_Option o USING (question_id)'
  const [cart, custom] = await Promise.all([
    rows(pool, `${fields} FROM Study_Cart s JOIN Question q USING (question_id) ${joins}
      WHERE s.learner_id=? AND q.is_active ORDER BY s.saved_at DESC, q.question_id DESC, o.option_no`, [learner]),
    rows(pool, `${fields} FROM Question q ${joins}
      WHERE q.owner_learner_id=? AND q.is_active ORDER BY q.question_id DESC, o.option_no`, [learner]),
  ])
  return { studyCart: present(cart), customQuestions: present(custom) }
}

export async function bookmark(learner, input) {
  await atomic(async (db) => {
    await one(db, 'SELECT learner_id FROM Learner WHERE learner_id=? FOR UPDATE', [learner])
    const { id } = await resolveQuestion(db, learner, input)
    await rows(db, `INSERT INTO Study_Cart VALUES (?,?,UTC_TIMESTAMP())
      ON DUPLICATE KEY UPDATE saved_at=Study_Cart.saved_at`, [learner, id])
  })
  return deck(learner)
}

export async function removeBookmark(learner, publicId) {
  if (publicId) {
    await rows(pool, 'DELETE s FROM Study_Cart s JOIN Question q USING (question_id) WHERE s.learner_id=? AND q.public_id=?', [learner, publicId])
  } else {
    await rows(pool, 'DELETE FROM Study_Cart WHERE learner_id=?', [learner])
  }
  return deck(learner)
}

export async function customQuestion(learner, action, publicId, body) {
  await atomic(async (db) => {
    await one(db, 'SELECT learner_id FROM Learner WHERE learner_id=? FOR UPDATE', [learner])
    const old = publicId && await one(db, 'SELECT question_id FROM Question WHERE owner_learner_id=? AND public_id=? AND is_active', [learner, publicId])
    if (publicId) {
      check(old, 'Question not found.', 404)
      await rows(db, 'UPDATE Question SET is_active=FALSE WHERE question_id=?', [old.question_id])
    }
    if (action === 'DELETE') {
      await rows(db, 'DELETE FROM Study_Cart WHERE learner_id=? AND question_id=?', [learner, old.question_id])
      return
    }
    const item = normalize(body, 'CUSTOM')
    const newId = await save(db, item, hash(randomUUID()), publicId || `custom-${randomUUID()}`, learner)
    if (old) {
      await rows(db, 'UPDATE Study_Cart SET question_id=? WHERE learner_id=? AND question_id=?', [newId, learner, old.question_id])
    }
  })
  return deck(learner)
}
