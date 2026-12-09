// Mixed-category attempts and attempts combining both sources appear in both views.
export function getMasteryStats(results, source) {
  const matching = results.flatMap(result => {
    const sources = result.sources || []
    const mixed = result.categoryName === 'Mixed' ||
      (sources.includes('CURATED') && sources.includes('OPENTDB'))
    if (mixed) return [{ ...result, categoryName: 'Mixed' }]
    if (sources.includes(source) || (!sources.length && source === 'CURATED')) return [result]
    return []
  })
  return getDashboardStats(matching).categoryStats
}

export function getDashboardStats(results) {
  if (results.length === 0) {
    return {
      totalAttempts: 0,
      totalQuestionsAnswered: 0,
      totalCorrect: 0,
      avgAccuracy: 0,
      avgScore: 0,
      bestScore: 0,
      categoryStats: {},
    }
  }

  const totalAttempts = results.length
  const totalQuestionsAnswered = results.reduce((acc, r) => acc + (r.total || 0), 0)
  const totalCorrect = results.reduce((acc, r) => acc + (r.correct || 0), 0)
  const avgScore = Math.round(
    results.reduce((acc, r) => acc + (r.percentage || 0), 0) / totalAttempts
  )
  const avgAccuracy = Math.round(
    results.reduce(
      (acc, r) => acc + (r.accuracy !== undefined ? r.accuracy : r.percentage || 0),
      0
    ) / totalAttempts
  )
  const bestScore = Math.max(...results.map((r) => r.percentage || 0))

  // Category breakdown
  const categoryStats = {}
  results.forEach((r) => {
    const cat = r.categoryName || 'General'
    if (!categoryStats[cat]) {
      categoryStats[cat] = { attempts: 0, totalScore: 0, totalCorrect: 0, totalQuestions: 0 }
    }
    categoryStats[cat].attempts += 1
    categoryStats[cat].totalScore += r.percentage || 0
    categoryStats[cat].totalCorrect += r.correct || 0
    categoryStats[cat].totalQuestions += r.total || 0
  })

  return {
    totalAttempts,
    totalQuestionsAnswered,
    totalCorrect,
    avgAccuracy,
    avgScore,
    bestScore,
    categoryStats,
  }
}
