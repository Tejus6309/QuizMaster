import { useState } from 'react'

export default function GitHubProfileViewer() {
  const [username, setUsername] = useState('')
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function searchProfile(event) {
    event.preventDefault()
    setError('')
    setProfile(null)
    if (!username.trim()) {
      setError('Enter a GitHub username.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('https://api.github.com/users/' + encodeURIComponent(username.trim()), {
        signal: AbortSignal.timeout?.(8000),
      })
      if (response.status === 404) throw new Error('GitHub user not found.')
      if (!response.ok) throw new Error('GitHub is unavailable. Please retry.')
      setProfile(await response.json())
    } catch (err) {
      setError(err.name === 'TimeoutError' ? 'Request timed out. Please retry.' : err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="profile-section-card">
      <h3 className="profile-section-title">GitHub Profile Viewer</h3>
      <p className="qm-github-description">Look up public developer profiles for learning and collaboration.</p>
      <form onSubmit={searchProfile} className="qm-github-form">
        <label htmlFor="github-username">GitHub username</label>
        <input id="github-username" className="qm-input" value={username}
          onChange={(e) => setUsername(e.target.value)} disabled={loading}
          placeholder="e.g. octocat" />
        <button className="btn btn--primary btn--sm" disabled={loading}>
          {loading ? 'Loading...' : error ? 'Retry search' : 'Search'}
        </button>
      </form>
      {loading && <p role="status">Fetching profile...</p>}
      {error && <p role="alert" className="qm-form-error">{error}</p>}
      {profile && (
        <div className="qm-github-result">
          <strong>{profile.name || profile.login}</strong>
          <p>@{profile.login}</p>
          <p>{profile.public_repos} public repositories · {profile.followers} followers</p>
          <a href={'https://github.com/' + encodeURIComponent(profile.login)} target="_blank" rel="noreferrer">
            View public profile
          </a>
        </div>
      )}
    </section>
  )
}
