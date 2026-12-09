import { Link } from 'react-router-dom'
import { categories, questionBank } from '../data/questionBank.js'
import SubjectCard from '../components/SubjectCard.jsx'

export default function LandingScreen({ onStart }) {
  const question = questionBank.find(q => q.category === 'science' && q.options.length === 4)
  return <div className="qm-public">
    <section className="qm-hero">
      <div className="qm-hero-inner">
        <div className="qm-hero-copy">
          <p className="qm-eyebrow light">THE SMARTER WAY TO LEARN</p>
          <h1>Small quizzes.<br/><em>Big knowledge.</em></h1>
          <p>Challenge yourself, discover new subjects and make learning a habit. Your next breakthrough is just one question away.</p>
          <div className="qm-public-actions">
              <Link className="qm-primary gold" to="/explore">Start a quiz →</Link>
              <Link className="qm-outline" to="/setup">Customize challenge</Link>
          </div>
          <p className="qm-hero-note">✓ Personalized practice · Learn at your own pace</p>
        </div>
        <div className="qm-hero-preview">
          <p className="qm-eyebrow light">THE DAILY CHALLENGE</p>
          <div className="qm-preview-card">
            <div className="qm-preview-top"><span className="qm-subject-icon">⚗</span><span className="qm-easy-badge">Science</span></div>
            <p>QUESTION 1 OF 10</p><h3>{question.question}</h3>
            {question.options.map((option,i) => <div className={'qm-preview-option ' + (i===question.correctIndex?'correct':'')} key={i}>
              <span>{'ABCD'[i]}</span>{typeof option==='string'?option:option.opt}
              {i===question.correctIndex && <b>✓</b>}
            </div>)}
            <div className="qm-preview-progress"><span/></div><small>Keep going. You've got this!</small>
          </div>
        </div>
      </div>
    </section>
    <div className="qm-public-inner">
      <div className="qm-trust">
        <div><b>{categories.length.toString().padStart(2,'0')}</b><span>Subjects to explore</span></div>
        <div><b>{questionBank.length}+</b><span>Curated questions</span></div>
        <div><b>20s</b><span>Per-question challenge</span></div>
        <div><b>✦</b><span>Track your progress</span></div>
      </div>
      <section className="qm-public-section">
        <div className="qm-public-heading"><div><p className="qm-eyebrow">EXPLORE & LEARN</p><h2>Pick your next challenge</h2><p>Explore your favorite subjects, then customize your quiz.</p></div><Link className="qm-secondary" to="/explore">View all quizzes →</Link></div>
        <div className="qm-subject-grid">{categories.slice(0,3).map(category => <SubjectCard key={category.id} category={category} difficulty="all" onStart={onStart}/>)}</div>
      </section>
      <section className="qm-public-section"><p className="qm-eyebrow">YOUR LEARNING JOURNEY</p><h2>Make every question count</h2>
        <div className="qm-subject-grid">{[['01','Choose a challenge','Pick a curated subject or fetch live trivia from the internet.','/setup'],['02','Build a study deck','Save tricky questions, create your own and practice them again.','/deck'],['03','Review and improve','Track scores, review wrong answers and learn from your dashboard.','/dashboard']].map(([n,title,body,url]) => <Link key={n} className="qm-feature-card" to={url}><b>{n}</b><h3>{title}</h3><p>{body}</p><span>Explore feature →</span></Link>)}</div>
      </section>
    </div>
  </div>
}
