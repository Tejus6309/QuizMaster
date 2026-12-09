import { memo } from 'react'
import { questionBank } from '../data/questionBank.js'

const icons = {science:'⚗',history:'⌛',geography:'◎',movies:'▶',sports:'★',music:'♫'}
const descriptions = {science:'Discover the wonders of everyday science.',history:'Explore remarkable moments in history.',geography:'Travel the globe, one question at a time.',movies:'Test your knowledge of films and television.',sports:'Put your sporting knowledge to the test.',music:'Explore artists, instruments and musical facts.',tech:'Put your computing knowledge to the test.',math:'Sharpen your reasoning and number skills.',general:'A mix of general knowledge questions.'}

const SubjectCard = memo(function SubjectCard({ category, difficulty, onStart }) {
  const questions = questionBank.filter(q => q.category===category.id && (difficulty==='all'||q.difficulty===difficulty))
  const count = Math.min(10,questions.length)
  return <article className="qm-subject-card">
    <span className={'qm-subject-icon '+category.id}>{icons[category.id]||'✦'}</span>
    <span className="qm-easy-badge">{difficulty==='all'?'Mixed':difficulty}</span>
    <small>{category.name}</small><h3>{category.name} Challenge</h3><p>{descriptions[category.id]}</p>
    <div className="qm-card-meta"><span>▤ {count} questions</span><span>◷ {Math.ceil(count*20/60)} min</span></div>
    <button className="qm-card-button" disabled={!count} onClick={()=>onStart(category.id,difficulty,count)}>Start quiz <span>→</span></button>
  </article>
})

export default SubjectCard
