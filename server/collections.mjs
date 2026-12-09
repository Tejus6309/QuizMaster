import { all, eq, first, insert, patch, remove } from './db.mjs'
import { check, string } from './validate.mjs'
import { questionBank } from '../src/data/questionBank.js'

const curatedIds = new Set(questionBank.map(q => String(q.id)))
export async function collections(learner, method, id, body) {
  const owned = { learner_id: eq(learner) }
  if (method === 'GET') {
    const items = await all('qm_collections', { ...owned, order: 'collection_id.desc' })
    return { items: items.map(item => ({ id: String(item.collection_id), title: item.title,
      description: item.description, questionIds: item.question_refs })) }
  }
  if (id) check(/^\d+$/.test(id), 'Invalid quiz collection ID.')
  const filters = { ...owned, collection_id: eq(id) }
  if (method === 'DELETE') {
    check((await remove('qm_collections', filters)).length, 'Quiz collection not found.', 404)
    return {}
  }
  const title = string(body.title, 120, 'title')
  const description = string(body.description || '', 500, 'description', false)
  check(Array.isArray(body.questionIds) && body.questionIds.length > 0 && body.questionIds.length <= 50, 'Select between 1 and 50 questions.')
  const question_refs = [...new Set(body.questionIds.map(q => string(String(q), 120, 'question ID')))]
  for (const questionId of question_refs) {
    if (!curatedIds.has(questionId)) {
      const found = await first('qm_questions', { ...owned, public_id: eq(questionId), active: 'eq.true', 'source_type': 'eq.CUSTOM' })
      check(found, 'A selected question is unavailable.')
    }
  }
  const fields = { title, description, question_refs }
  if (method === 'POST') {
    const [item] = await insert('qm_collections', { ...fields, learner_id: learner })
    return { id: String(item.collection_id) }
  }
  check((await patch('qm_collections', filters, fields)).length, 'Quiz collection not found.', 404)
  return { id }
}
