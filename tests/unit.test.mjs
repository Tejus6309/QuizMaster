import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateRegistration } from '../src/utils/registration.js'
import { getDashboardStats, getMasteryStats } from '../src/utils/dashboardStats.js'
import { getGrade, formatTime, shuffle } from '../src/utils/helpers.js'

test('dashboard handles no attempts', () => {
  assert.equal(getDashboardStats([]).avgScore, 0)
})

test('dashboard aggregates two attempts', () => {
  const results = [
    { categoryName: 'Science', percentage: 80, correct: 4, total: 5 },
    { categoryName: 'Science', percentage: 100, correct: 5, total: 5 },
  ]
  const stats = getDashboardStats(results)
  assert.equal(stats.avgAccuracy, 90)
  assert.equal(stats.bestScore, 100)
  assert.equal(stats.totalCorrect, 9)
  assert.equal(stats.categoryStats.Science.attempts, 2)
})

test('mastery separates sources and includes mixed attempts once in both', () => {
  const results = [
    { categoryName: 'History', percentage: 80, sources: ['CURATED'] },
    { categoryName: 'History', percentage: 20, sources: ['OPENTDB'] },
    { categoryName: 'Mixed', percentage: 60, sources: ['CURATED'] },
    { categoryName: 'Mixed', percentage: 90, sources: ['OPENTDB'] },
    { categoryName: 'Cart', percentage: 100, sources: ['CURATED', 'OPENTDB'] },
    { categoryName: 'Science & Nature', percentage: 70, sources: ['OPENTDB'] },
  ]
  const curated = getMasteryStats(results, 'CURATED')
  const api = getMasteryStats(results, 'OPENTDB')
  assert.equal(curated.History.totalScore, 80)
  assert.equal(api.History.totalScore, 20)
  assert.equal(curated['Science & Nature'], undefined)
  assert.equal(api['Science & Nature'].totalScore, 70)
  assert.deepEqual(curated.Mixed, api.Mixed)
  assert.equal(api.Mixed.attempts, 3)
  assert.equal(api.Mixed.totalScore, 250)
  assert.equal(getDashboardStats(results).totalAttempts, 6)
})

test('grade and timer formatting', () => {
  assert.equal(getGrade(85).letter, 'B')
  assert.equal(formatTime(65), '1:05')
})

test('shuffle preserves the original array and all items', () => {
  const original = [1, 2, 3, 4]
  assert.deepEqual(shuffle(original).sort(), original)
  assert.deepEqual(original, [1, 2, 3, 4])
})

test('registration rejects invalid email and mismatched passwords', () => {
  const form = { fullName: 'Test Student', email: 'invalid', password: 'quiz123', confirmPassword: 'quiz123' }
  assert.equal(validateRegistration(form), 'Please enter a valid email.')
  assert.equal(validateRegistration({ ...form, email: 'student@example.com', confirmPassword: 'wrong' }), 'Passwords do not match.')
  assert.equal(validateRegistration({ ...form, email: 'student@example.com' }), '')
})
