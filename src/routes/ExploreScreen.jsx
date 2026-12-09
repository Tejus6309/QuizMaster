import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { categories, questionBank, difficultyLevels } from '../data/questionBank.js'
import { useDebounce } from '../hooks/useDebounce.js'

import SubjectCard from '../components/SubjectCard.jsx'

export default function ExploreScreen({ onStart }) {
  const [search,setSearch]=useState(''), [subject,setSubject]=useState('all')
  const [difficulty,setDifficulty]=useState('all'), [sort,setSort]=useState('recommended'), [page,setPage]=useState(1)
  const query=useDebounce(search)
  const filtered=useMemo(()=>{
    const list=categories.filter(c=>(subject==='all'||c.id===subject)&&c.name.toLowerCase().includes(query.toLowerCase())&&questionBank.some(q=>q.category===c.id&&(difficulty==='all'||q.difficulty===difficulty)))
    if(sort==='name') list.sort((a,b)=>a.name.localeCompare(b.name))
    return list
  },[subject,query,difficulty,sort])
  const totalPages=Math.max(1,Math.ceil(filtered.length/3)), current=Math.min(page,totalPages)
  function reset(setter,value){setter(value);setPage(1)}
  return <section className="qm-public qm-explore">
    <div className="qm-public-heading"><div><p className="qm-eyebrow">YOUR NEXT CHALLENGE</p><h1>Explore quizzes</h1><p>Choose a subject and build your confidence, one answer at a time.</p></div><Link className="qm-primary" to="/setup">Customize / live trivia →</Link></div>
    <div className="qm-explore-filters">
      <label>Search quizzes<input type="search" value={search} onChange={e=>reset(setSearch,e.target.value)} placeholder="Search by subject…"/></label>
      <label>Category<select value={subject} onChange={e=>reset(setSubject,e.target.value)}><option value="all">All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Difficulty<select value={difficulty} onChange={e=>reset(setDifficulty,e.target.value)}>{difficultyLevels.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <label>Sort by<select value={sort} onChange={e=>reset(setSort,e.target.value)}><option value="recommended">Recommended</option><option value="name">Name (A–Z)</option></select></label>
    </div>
    <div className="qm-public-heading qm-explore-count"><strong>{filtered.length} subjects available</strong><small>Page {current} of {totalPages}</small></div>
    <div className="qm-subject-grid">{filtered.slice((current-1)*3,current*3).map(category=><SubjectCard key={category.id} category={category} difficulty={difficulty} onStart={onStart}/>)}</div>
    {!filtered.length&&<p className="qm-empty">No subjects match these filters.</p>}
    <div className="qm-public-pagination"><button className="qm-secondary" disabled={current===1} onClick={()=>setPage(current-1)}>← Previous</button><span>{current} / {totalPages}</span><button className="qm-secondary" disabled={current===totalPages} onClick={()=>setPage(current+1)}>Next →</button></div>
  </section>
}
