export const databaseEnabled = true

export async function databaseRequest(path, method = 'GET', payload, options = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      ...(payload === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      ...options,
    })
  } catch {
    throw new Error('QuizMaster could not reach the database service. Please try again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new Error(data?.error || 'The database service is unavailable. Please try again.')
  }
  return data
}
