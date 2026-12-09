import { useState } from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { jest, test, expect } from '@jest/globals'
import GitHubProfileViewer from '../src/components/GitHubProfileViewer.jsx'
import StatCard from '../src/components/StatCard.jsx'
import Pagination from '../src/components/common/Pagination.jsx'
import SearchInput from '../src/components/common/SearchInput.jsx'
import Modal from '../src/components/common/Modal.jsx'
import Tabs from '../src/components/common/Tabs.jsx'
import { useDebounce } from '../src/hooks/useDebounce.js'
import { getDashboardStats } from '../src/utils/dashboardStats.js'
import { Target } from '../src/components/icons/Icons.jsx'

test('unit: empty dashboard starts at zero', () => {
  expect(getDashboardStats([]).avgAccuracy).toBe(0)
})

test('integration: dashboard calculations appear in a stat card', () => {
  const stats = getDashboardStats([{ percentage: 80, total: 5, correct: 4 }])
  render(<StatCard icon={Target} color="green" label="Average Accuracy" value={`${stats.avgAccuracy}%`} detail="4 Correct Answers" />)
  expect(screen.getByText('80%')).toBeInTheDocument()
  expect(screen.getByText('4 Correct Answers')).toBeInTheDocument()
})

test('UI: pagination moves to the next page', () => {
  function Demo() {
    const [page, setPage] = useState(1)
    return <Pagination currentPage={page} totalItems={20} pageSize={10} onPageChange={setPage} />
  }
  render(<Demo />)
  fireEvent.click(screen.getByRole('button', { name: 'Next Page' }))
  expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('button', { name: 'Next Page' })).toBeDisabled()
})

test('integration: search waits until typing stops', () => {
  jest.useFakeTimers()
  try {
    function Demo() {
      const [text, setText] = useState('')
      const query = useDebounce(text)
      return <>
        <SearchInput value={text} onChange={setText} />
        <output>{query || 'No search'}</output>
      </>
    }
    render(<Demo />)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Science' } })
    expect(screen.getByText('No search')).toBeInTheDocument()
    act(() => jest.advanceTimersByTime(300))
    expect(screen.getByText('Science')).toBeInTheDocument()
  } finally {
    jest.useRealTimers()
  }
})

test('UI: modal closes using Escape', () => {
  const close = jest.fn()
  render(<Modal isOpen onClose={close} title="Delete question">Are you sure?</Modal>)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(close).toHaveBeenCalledTimes(1)
})

test('UI: selecting a tab notifies the parent', () => {
  const change = jest.fn()
  render(<Tabs activeTab="cart" onChange={change} tabs={[{ id: 'cart', label: 'Cart' }, { id: 'explorer', label: 'Explorer' }]} />)
  fireEvent.click(screen.getByRole('tab', { name: 'Explorer' }))
  expect(change).toHaveBeenCalledWith('explorer')
})

test('integration: GitHub profile handles an empty username', () => {
  render(<GitHubProfileViewer />)
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a GitHub username.')
})

test('integration: GitHub profile fetches and displays a public user', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ login: 'student', name: 'Student', public_repos: 4, followers: 2 }),
  })
  try {
    render(<GitHubProfileViewer />)
    fireEvent.change(screen.getByLabelText('GitHub username'), { target: { value: 'student' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('@student')).toBeInTheDocument()
    expect(screen.getByText('4 public repositories · 2 followers')).toBeInTheDocument()
  } finally {
    globalThis.fetch = originalFetch
  }
})
