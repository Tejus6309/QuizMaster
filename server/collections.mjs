import { pool, rows, one } from './db.mjs'
import { check, string } from './validate.mjs'
import { questionBank } from '../src/data/questionBank.js'

const curatedIds = new Set(questionBank.map(q => String(q.id)))

export async function collections(learner, method, id, body) {
  try {
    if (method === 'GET') {
      const items = await rows(pool, 'SELECT saved_quiz_id AS id, title, description, question_refs FROM Saved_Quiz WHERE learner_id=? ORDER BY saved_quiz_id DESC', [learner])
      return { items: items.map(item => ({
        id: String(item.id), title: item.title, description: item.description,
        questionIds: typeof item.question_refs === 'string' ? JSON.parse(item.question_refs) : item.question_refs,
      })) }
    }

    if (method === 'DELETE') {
      const result = await rows(pool, 'DELETE FROM Saved_Quiz WHERE saved_quiz_id=? AND learner_id=?', [id, learner])
      check(result.affectedRows > 0, 'Quiz collection not found.', 404)
      return {}
    }

    const title = string(body.title, 120, 'title')
    const description = string(body.description || '', 500, 'description', false)
    check(Array.isArray(body.questionIds) && body.questionIds.length > 0 && body.questionIds.length <= 50, 'Select between 1 and 50 questions.')
    const questionIds = [...new Set(body.questionIds.map(q => string(String(q), 120, 'question ID')))]
    for (const questionId of questionIds) {
      if (!curatedIds.has(questionId)) {
        const found = await one(pool, 'SELECT question_id FROM Question WHERE public_id=? AND owner_learner_id=? AND is_active', [questionId, learner])
        check(found, 'A selected question is unavailable.')
      }
    }
    if (method === 'POST') {
      const result = await rows(pool, 'INSERT INTO Saved_Quiz (learner_id,title,description,question_refs) VALUES (?,?,?,?)', [learner,title,description,JSON.stringify(questionIds)])
      return { id: String(result.insertId) }
    }
    const result = await rows(pool, 'UPDATE Saved_Quiz SET title=?, description=?, question_refs=? WHERE saved_quiz_id=? AND learner_id=?', [title,description,JSON.stringify(questionIds),id,learner])
    check(result.affectedRows > 0, 'Quiz collection not found.', 404)
    return { id }
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') check(false, 'Run database/04-saved-quizzes.sql to enable saved quiz collections.', 503)
    throw error
  }
}
