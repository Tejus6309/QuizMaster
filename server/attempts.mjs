import { createHash } from 'node:crypto'
import { atomic, one, pool, rows } from './db.mjs'
import { categoryId, categoryLabel, resolveQuestion } from './catalog.mjs'
import { check, integer, string } from './validate.mjs'

const timer = 20
const modes = new Set(['CURATED', 'ONLINE', 'CART', 'CUSTOM', 'RETRY'])

export function runId(value) {
  check(typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value), 'Invalid attempt ID.')
  return value
}

export async function startAttempt(learner, body) {
  const id = runId(body.id)
  const title = string(body.title, 120, 'quiz title')
  const category = string(body.category, 80, 'quiz category')
  const difficulty = string(body.difficulty || 'mixed', 8, 'difficulty')
  check(modes.has(body.mode), 'Invalid quiz mode.')
  check(Array.isArray(body.questions) && body.questions.length > 0 && body.questions.length <= 200, 'Use 1–200 questions per quiz.')

  return atomic(async (db) => {
    await one(db, 'SELECT learner_id FROM Learner WHERE learner_id=? FOR UPDATE', [learner])
    const questions = []
    for (const question of body.questions) {
      check(Array.isArray(question?.options), 'Missing display options.')
      const stored = await resolveQuestion(db, learner, question)
      const unmatched = stored.options.slice()
      check(unmatched.length === question.options.length, 'A question has changed. Start a fresh quiz.', 409)
      const optionNos = question.options.map((option) => {
        const label = string(option?.opt, 250, 'display option')
        const match = unmatched.findIndex((candidate) => candidate.opt === label
          && Boolean(candidate.isCorrect) === option.isCorrect)
        check(match >= 0, 'A question has changed. Start a fresh quiz.', 409)
        return unmatched.splice(match, 1)[0].option_no
      })
      if (!questions.some((item) => item.questionId === stored.id)) {
        questions.push({ questionId: stored.id, optionNos })
      }
    }
    check(questions.length === body.questions.length, 'This selection contains the same question twice. Start a fresh quiz.')

    const quizCode = createHash('sha256').update(JSON.stringify([
      body.mode, categoryLabel(category), title, timer, questions.map((q) => q.questionId),
    ])).digest('hex').slice(0, 20)
    const existing = await one(db, `SELECT a.quiz_id, q.quiz_code FROM Attempt a JOIN Quiz q USING (quiz_id)
      WHERE a.learner_id=? AND a.client_run_id=?`, [learner, id])
    if (existing) {
      check(existing.quiz_code === quizCode, 'This attempt was already started with a different quiz.', 409)
      return { id, questions }
    }

    const categoryKey = await categoryId(db, category)
    const quiz = await rows(db, `INSERT INTO Quiz (quiz_code,category_id,title,timer_sec_per_item,quiz_mode,status)
      VALUES (?,?,?,?,?,'PUBLISHED') ON DUPLICATE KEY UPDATE quiz_id=LAST_INSERT_ID(quiz_id)`,
      [quizCode, categoryKey, title, timer, body.mode])
    for (const [i, question] of questions.entries()) {
      await rows(db, `INSERT INTO Quiz_Question (quiz_id,question_id,position_no) VALUES (?,?,?)
        ON DUPLICATE KEY UPDATE position_no=Quiz_Question.position_no`, [quiz.insertId, question.questionId, i + 1])
    }

    const next = await one(db, 'SELECT COALESCE(MAX(attempt_no),0)+1 AS n FROM Attempt WHERE quiz_id=? AND learner_id=?',
      [quiz.insertId, learner])
    await rows(db, `INSERT INTO Attempt (quiz_id,learner_id,attempt_no,started_at,client_run_id,difficulty_label)
      VALUES (?,?,?,UTC_TIMESTAMP(),?,?)`, [quiz.insertId, learner, next.n, id, difficulty])
    return { id, questions }
  })
}

const historyQuery = `
SELECT a.client_run_id AS id, a.submitted_at AS date, a.difficulty_label AS difficulty,
       TIMESTAMPDIFF(SECOND,a.started_at,a.submitted_at) AS time,
       CASE WHEN q.quiz_mode IN ('CART','CUSTOM','RETRY') THEN q.title ELSE c.category_name END AS categoryName,
       v.earned_points, v.possible_points, v.question_count, v.answered_count, v.correct_count
FROM Attempt a
JOIN Quiz q USING (quiz_id)
JOIN Category c USING (category_id)
JOIN v_submitted_scores v ON v.quiz_id=a.quiz_id AND v.learner_id=a.learner_id AND v.attempt_no=a.attempt_no
WHERE a.learner_id=?`

function format(row) {
  const correct = Number(row.correct_count)
  const answered = Number(row.answered_count)
  const total = Number(row.question_count)
  return {
    id: row.id, date: row.date, difficulty: row.difficulty, time: row.time, categoryName: row.categoryName,
    correct, incorrect: answered - correct, skipped: total - answered, total,
    percentage: Math.round(100 * Number(row.earned_points) / Number(row.possible_points)),
    accuracy: answered ? Math.round(100 * correct / answered) : 0,
  }
}

export async function history(learner) {
  return (await rows(pool, `${historyQuery} ORDER BY a.submitted_at DESC, a.client_run_id`, [learner])).map(format)
}

export async function finishAttempt(learner, id, body) {
  runId(id)
  check(Array.isArray(body.answers) && body.answers.length <= 200, 'Invalid attempt answers.')
  return atomic(async (db) => {
    const attempt = await one(db, `SELECT a.*, q.timer_sec_per_item,
      TIMESTAMPDIFF(SECOND,a.started_at,UTC_TIMESTAMP()) AS elapsed
      FROM Attempt a JOIN Quiz q USING (quiz_id)
      WHERE a.learner_id=? AND a.client_run_id=? FOR UPDATE`, [learner, id])
    check(attempt, 'Attempt not found.', 404)
    check(attempt.status !== 'ABANDONED', 'This attempt was abandoned.', 409)
    if (attempt.status === 'OPEN') {
      const seen = new Set()
      for (const answer of body.answers) {
        const questionId = integer(answer?.questionId, 1, 2147483647, 'question ID')
        const option = integer(answer.optionNo, 1, 6, 'option')
        const seconds = integer(answer.secondsUsed, 0, attempt.timer_sec_per_item, 'question time')
        const offset = integer(answer.offset, 0, Math.max(0, attempt.elapsed), 'answer timestamp')
        check(!seen.has(questionId), 'A question has more than one answer.')
        seen.add(questionId)
        try {
          await rows(db, `INSERT INTO Attempt_Answer VALUES
            (?,?,?,?,?,DATE_ADD(?, INTERVAL ? SECOND),?)`,
            [attempt.quiz_id, learner, attempt.attempt_no, questionId, option, attempt.started_at, offset, seconds])
        } catch (error) {
          if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
            check(false, 'An option does not belong to an assigned question.')
          }
          throw error
        }
      }
      await rows(db, "UPDATE Attempt SET status='SUBMITTED', submitted_at=UTC_TIMESTAMP() WHERE learner_id=? AND client_run_id=?",
        [learner, id])
    }
    return format(await one(db, `${historyQuery} AND a.client_run_id=?`, [learner, id]))
  })
}

export async function abandon(learner, id) {
  await rows(pool, "UPDATE Attempt SET status='ABANDONED' WHERE learner_id=? AND client_run_id=? AND status='OPEN'", [learner, runId(id)])
}

export async function removeHistory(learner, id) {
  if (id) {
    await rows(pool, "DELETE FROM Attempt WHERE learner_id=? AND client_run_id=? AND status='SUBMITTED'", [learner, runId(id)])
  } else {
    await rows(pool, "DELETE FROM Attempt WHERE learner_id=? AND status='SUBMITTED'", [learner])
  }
  return history(learner)
}
