import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useQuizStore } from '../store/useQuizStore.js'
import { questionBank } from '../data/questionBank.js'
import { collectionRequest } from '../lib/collectionsApi.js'
import Modal from '../components/common/Modal.jsx'
import SearchInput from '../components/common/SearchInput.jsx'

const blank = { title: '', description: '', questionIds: [] }

export default function CollectionsScreen({ onStart }) {
  const { user } = useAuth(), { showToast } = useToast()
  const customQuestions = useQuizStore(s => s.customQuestions)
  const bank = useMemo(() => [...questionBank, ...customQuestions], [customQuestions])
  const [items,setItems] = useState([]), [form,setForm] = useState(null)
  const [loading,setLoading] = useState(true), [busy,setBusy] = useState(false)
  const [error,setError] = useState(''), [search,setSearch] = useState(''), [target,setTarget] = useState(null)
  const reload = useCallback(async () => {
    setLoading(true); setError('')
    try { setItems((await collectionRequest(user.id)).items) }
    catch(err) { setError(err.message) }
    finally { setLoading(false) }
  }, [user.id])
  useEffect(() => {
    let active = true
    collectionRequest(user.id).then(data => {
      if (active) setItems(data.items)
    }).catch(err => {
      if (active) setError(err.message)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [user.id])
  const filtered = bank.filter(q => (q.question + ' ' + q.category).toLowerCase().includes(search.toLowerCase()))

  function toggle(id) {
    setForm(prev => ({ ...prev, questionIds: prev.questionIds.includes(id)
      ? prev.questionIds.filter(q => q !== id) : [...prev.questionIds, id] }))
  }
  async function save(event) {
    event.preventDefault()
    if (!form.title.trim() || !form.questionIds.length || form.questionIds.length > 50) {
      showToast('Enter a title and choose 1–50 questions.', 'error'); return
    }
    setBusy(true)
    try {
      await collectionRequest(user.id, form.id ? 'PUT' : 'POST', form)
      showToast('Quiz collection saved!', 'success'); setForm(null); await reload()
    } catch(err) { showToast(err.message,'error') }
    finally { setBusy(false) }
  }
  async function remove() {
    if (busy) return
    setBusy(true)
    try { await collectionRequest(user.id,'DELETE',target); showToast('Quiz collection deleted.','success'); setTarget(null); await reload() }
    catch(err) { showToast(err.message,'error') }
    finally { setBusy(false) }
  }
  function start(item) {
    const questions = bank.filter(q => item.questionIds.includes(String(q.id)))
    if (questions.length !== item.questionIds.length) { showToast('Some questions were removed. Edit this collection first.', 'error'); return }
    onStart(questions,item.title)
  }

  return <section className="qm-public qm-explore">
    <div className="qm-public-heading"><div><p className="qm-eyebrow">YOUR PERSONAL QUIZ LIBRARY</p><h1>Manage quizzes</h1><p>Build reusable quizzes from curated and custom questions. Saved in Supabase.</p></div><button className="qm-primary" onClick={()=>{setForm(blank);setSearch('')}}>+ Create quiz</button></div>
    <Link className="qm-secondary" to="/deck/crud">Open Custom Question Studio →</Link>
    {loading && <p className="qm-empty" role="status">Loading collections...</p>}
    {error && <div className="qm-empty" role="alert">{error} <button className="qm-secondary" onClick={reload}>Retry</button></div>}
    {!loading && !error && !items.length && !form && <p className="qm-empty">No saved quizzes yet. Create your first collection.</p>}
    {form ? <form className="qm-collection-form" onSubmit={save}>
      <h2>{form.id?'Edit quiz':'Create quiz'}</h2>
      <label>Quiz title<input maxLength={120} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/></label>
      <label>Description<input maxLength={500} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      <h3>Choose questions ({form.questionIds.length} selected)</h3>
      <SearchInput value={search} onChange={setSearch} placeholder="Search question bank..." />
      <div className="qm-collection-questions">{filtered.map(q=><label key={q.id}><input type="checkbox" checked={form.questionIds.includes(String(q.id))} onChange={()=>toggle(String(q.id))}/><span>{q.question}<small>{q.category} · {q.difficulty}</small></span></label>)}</div>
      <div className="qm-public-actions"><button className="qm-primary" disabled={busy}>{busy?'Saving...':'Save quiz'}</button><button type="button" className="qm-secondary" onClick={()=>setForm(null)}>Cancel</button></div>
    </form> : <div className="qm-subject-grid qm-collections-grid">{items.map(item=><article className="qm-subject-card" key={item.id}><span className="qm-subject-icon">✦</span><small>Personal collection</small><h3>{item.title}</h3><p>{item.description||'Your saved practice quiz.'}</p><div className="qm-card-meta">{item.questionIds.length} questions · {Math.ceil(item.questionIds.length*20/60)} min</div><button className="qm-card-button" onClick={()=>start(item)}>Start quiz →</button><div className="qm-public-actions"><button className="qm-secondary" onClick={()=>{setForm(item);setSearch('')}}>Edit</button><button className="qm-secondary" onClick={()=>setTarget(item)}>Delete</button></div></article>)}</div>}
    {target&&<Modal isOpen title="Delete saved quiz?" onClose={()=>setTarget(null)} footer={<><button className="qm-secondary" onClick={()=>setTarget(null)}>Cancel</button><button className="qm-primary" disabled={busy} onClick={remove}>Delete</button></>}>Delete this collection? Its original questions and attempt history will remain.</Modal>}
  </section>
}
