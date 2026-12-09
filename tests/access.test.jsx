import { render, screen, waitFor, fireEvent, within } from '@testing-library/react'
import { jest, test, expect, afterEach } from '@jest/globals'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import ProtectedRoute from '../src/components/ProtectedRoute.jsx'
import App from '../src/App.jsx'
import { AuthProvider } from '../src/context/AuthContext.jsx'
import { ToastProvider } from '../src/context/ToastContext.jsx'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch })

test('protected route redirects visitors to login', () => {
  render(<MemoryRouter initialEntries={['/dashboard']}><Routes>
    <Route path="/login" element={<h1>Login required</h1>} />
    <Route element={<ProtectedRoute user={null} />}>
      <Route path="/dashboard" element={<h1>Private dashboard</h1>} />
    </Route>
  </Routes></MemoryRouter>)
  expect(screen.getByText('Login required')).toBeInTheDocument()
  expect(screen.queryByText('Private dashboard')).not.toBeInTheDocument()
})

test('signed-in user can visit protected pages', () => {
  render(<MemoryRouter initialEntries={['/dashboard']}><Routes>
    <Route element={<ProtectedRoute user={{ id: '1' }} />}>
      <Route path="/dashboard" element={<h1>Private dashboard</h1>} />
    </Route>
  </Routes></MemoryRouter>)
  expect(screen.getByText('Private dashboard')).toBeInTheDocument()
})

function mountApp(user, history = []) {
  globalThis.fetch = jest.fn(async url => ({
    ok: true,
    json: async () => url.endsWith('/auth/me') ? { user } :
      url.endsWith('/deck') ? { studyCart: [], customQuestions: [] } : url.endsWith('/history') ? history : [],
  }))
  return render(<MemoryRouter><AuthProvider><ToastProvider><App /></ToastProvider></AuthProvider></MemoryRouter>)
}

test('first screen is login and registration without the navbar', async () => {
  mountApp(null)
  await screen.findByRole('button', { name: 'Sign In to QuizMaster' })
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  expect(screen.queryByText('THE DAILY CHALLENGE')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))
  expect(screen.getByRole('button', { name: 'Create Your Account' })).toBeInTheDocument()
})

test('app shows full navigation and quiz options after login', async () => {
  mountApp({ id: '1', email: 'student@example.com', user_metadata: { full_name: 'Student' } })
  await screen.findByRole('navigation')
  expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Manage quizzes' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /start a quiz/i })).toBeInTheDocument()
  await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith('/api/history', expect.anything()))
})


test('mastery toggle changes only the category breakdown, with mixed in both views', async () => {
  const base = { date: '2026-12-09T10:00:00Z', time: 10, correct: 1, total: 1 }
  mountApp({ id: '4', email: 'student@example.com', user_metadata: { full_name: 'Student' } }, [
    { ...base, id: 'curated', categoryName: 'History', percentage: 80, sources: ['CURATED'] },
    { ...base, id: 'online', categoryName: 'History', percentage: 20, sources: ['OPENTDB'] },
    { ...base, id: 'mixed', categoryName: 'Mixed', percentage: 60, sources: ['OPENTDB'] },
  ])
  fireEvent.click(await screen.findByRole('link', { name: 'Dashboard' }))
  const card = (await screen.findByRole('heading', { name: 'Category Mastery Breakdown' })).closest('section')
  const row = name => within(card).getByText(name, { exact: true }).closest('.qm-mastery-item')
  await waitFor(() => expect(within(row('History')).getByText('80%')).toBeInTheDocument())
  expect(within(row('Mixed')).getByText('60%')).toBeInTheDocument()
  expect(within(card).getByText('Science', { exact: true })).toBeInTheDocument()
  fireEvent.click(within(card).getByRole('tab', { name: 'Axios / Live API' }))
  expect(within(row('History')).getByText('20%')).toBeInTheDocument()
  expect(within(row('Mixed')).getByText('60%')).toBeInTheDocument()
  expect(within(card).getByText('Science & Nature', { exact: true })).toBeInTheDocument()
  expect(within(card).queryByText('Science', { exact: true })).not.toBeInTheDocument()
  expect(screen.getAllByRole('heading', { name: 'Category Mastery Breakdown' })).toHaveLength(1)
  const kpis = screen.getByRole('region', { name: 'Dashboard statistics' })
  expect(within(kpis).getByText('3', { exact: true })).toBeInTheDocument()
})

test('login reveals navigation and logout returns to login screen', async () => {
  const account = { id: '2', email: 'student@example.com', user_metadata: { full_name: 'Student' } }
  let session = null
  globalThis.fetch = jest.fn(async url => {
    if (url.endsWith('/auth/login')) session = account
    if (url.endsWith('/auth/logout')) session = null
    return {
      ok: true,
      json: async () => url.endsWith('/auth/me') || url.endsWith('/auth/login') ? { user: session } :
        url.endsWith('/deck') ? { studyCart: [], customQuestions: [] } : [],
    }
  })
  render(<MemoryRouter><AuthProvider><ToastProvider><App /></ToastProvider></AuthProvider></MemoryRouter>)
  fireEvent.change(await screen.findByLabelText('Email Address'), { target: { value: account.email } })
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'example123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign In to QuizMaster' }))
  await screen.findByRole('link', { name: /start a quiz/i })
  expect(screen.getByRole('navigation')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /student/i }))
  fireEvent.click(screen.getByRole('button', { name: /sign out/i }))
  await screen.findByRole('button', { name: 'Sign In to QuizMaster' })
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
})


test('login cannot display navigation when the browser session is missing', async () => {
  const account = { id: '3', email: 'student@example.com', user_metadata: { full_name: 'Student' } }
  globalThis.fetch = jest.fn(async url => ({
    ok: true,
    json: async () => url.endsWith('/auth/login') ? { user: account } : { user: null, sessionStatus: 'missing-cookie' },
  }))
  render(<MemoryRouter><AuthProvider><ToastProvider><App /></ToastProvider></AuthProvider></MemoryRouter>)
  fireEvent.change(await screen.findByLabelText('Email Address'), { target: { value: account.email } })
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'example123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign In to QuizMaster' }))
  await screen.findByText(/your browser did not return the login cookie/i)
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
})
