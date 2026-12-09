import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { randomUUID } from 'node:crypto'
import { data, eq } from '../server/db.mjs'
import { grade } from '../server/attempts.mjs'
import { normalize } from '../server/catalog.mjs'
import handler from '../api/handler.mjs'
import loginHandler from '../api/auth/login.mjs'
import signupHandler from '../api/auth/signup.mjs'
import logoutHandler from '../api/auth/logout.mjs'
import meHandler from '../api/auth/me.mjs'

test('PostgREST scalar filter preserves literal strings without adding quotes', () => {
  assert.equal(eq('a,b'), 'eq.a,b')
  assert.equal(eq('student@example.com'), 'eq.student@example.com')
  assert.equal(eq('a&b=c'), 'eq.a&b=c')
  const url = new URL('https://example.supabase.co/rest/v1/qm_learners')
  url.searchParams.set('email', eq('a&b=c'))
  assert.deepEqual([...url.searchParams], [['email', 'eq.a&b=c']])
  assert.equal(eq(42), 'eq.42')
})
test('server validates submitted answers and computes score', () => {
  const snapshot = [{questionId: 1, optionNos: [2,1], correctOption: 2}, {questionId: 2, optionNos: [1,2], correctOption: 1}]
  const answer = {questionId:1,optionNo:2,secondsUsed:5,offset:5}
  assert.deepEqual(grade(snapshot,[answer],10),{correct:1,incorrect:0,skipped:1,total:2,percentage:50,accuracy:100})
  assert.throws(()=>grade(snapshot,[answer,answer],10), /more than one answer/)
  assert.throws(()=>grade(snapshot,[{...answer,questionId:3}],10), /assigned question/)
  assert.throws(()=>grade(snapshot,[{...answer,secondsUsed:21}],30), /question time/)
})
test('custom question requires exactly one correct option', () => {
  assert.throws(()=>normalize({question:'Q', options:[{opt:'a',isCorrect:true},{opt:'b',isCorrect:true}]},'CUSTOM'), /exactly one/)
})

test('Vercel API lifecycle with an isolated mock Supabase Data API', async () => {
  const original = globalThis.fetch
  const prior = [process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY]
  process.env.SUPABASE_URL = 'https://example.supabase.co'
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
  const tables = Object.fromEntries(['learners','sessions','questions','attempts','collections'].map(name=>['qm_'+name,[]]))
  let next = 1
  const matches = (row,key,value) => {
    if (key === 'or') return row.bookmarked || row.item?.source === 'CUSTOM'
    if (['select','order','limit','offset','on_conflict'].includes(key)) return true
    const [op,...rest] = value.split('.')
    // Top-level scalar filters preserve quotes literally, just like PostgREST.
    const expected = rest.join('.')
    if (op === 'eq') return String(row[key]) === String(expected)
    if (op === 'lte') return String(row[key]) <= expected
    if (op === 'gt') return String(row[key]) > expected
    throw Error('Unknown filter '+value)
  }
  globalThis.fetch = async (url,options) => {
    assert.equal(options.headers.apikey,'sb_secret_test')
    assert.equal(options.headers.Authorization,undefined)
    const table = tables[url.pathname.split('/').at(-1)]
    assert.ok(table)
    const name = url.pathname.split('/').at(-1)
    const selected = table.filter(row=>[...url.searchParams].every(([key,value])=>matches(row,key,value)))
    const payload = options.body ? JSON.parse(options.body) : undefined
    let result = selected
    if (options.method === 'POST') {
      if (url.searchParams.has('on_conflict')) {
        const keys=url.searchParams.get('on_conflict').split(',')
        if (table.some(row=>keys.every(key=>row[key]===payload[key]))) return Response.json([])
      }
      if (name==='qm_learners' && table.some(row=>row.email===payload.email)) return Response.json({code:'23505'},{status:409})
      const row={...payload}
      if (name==='qm_learners') Object.assign(row,{learner_id:next++,registered_on:new Date().toISOString()})
      if (name==='qm_questions') Object.assign(row,{question_id:next++,active:true,bookmarked:false,source_type:row.item.source})
      if (name==='qm_attempts') Object.assign(row,{status:'OPEN',started_at:new Date().toISOString()})
      if (name==='qm_collections') row.collection_id=next++
      table.push(row);result=[row]
    } else if(options.method==='PATCH') {
      selected.forEach(row=>Object.assign(row,payload))
    } else if(options.method==='DELETE') {
      selected.forEach(row=>table.splice(table.indexOf(row),1))
    }
    if(url.searchParams.has('limit')) result=result.slice(Number(url.searchParams.get('offset')||0),Number(url.searchParams.get('offset')||0)+Number(url.searchParams.get('limit')))
    return Response.json(result)
  }
  async function api(path,method='GET',payload,cookie) {
    const req=Readable.from(payload===undefined?[]:[Buffer.from(JSON.stringify(payload))])
    Object.assign(req,{url:path,method,headers:{'content-type':'application/json',...(cookie?{cookie}:{})}})
    const headers={}
    let data
    const res={statusCode:200,setHeader:(key,value)=>{headers[key.toLowerCase()]=value},end:value=>{data=JSON.parse(value)}}
    const direct = { '/api/auth/login': loginHandler, '/api/auth/signup': signupHandler, '/api/auth/logout': logoutHandler, '/api/auth/me': meHandler }
    await (direct[path] || handler)(req,res)
    return {status:res.statusCode,data,cookie:headers['set-cookie']?.split(';')[0],setCookie:headers['set-cookie']}
  }
  try {
    assert.deepEqual((await api('/api/handler?__qm_route=health')).data,{ok:true,database:'supabase'})
    assert.equal((await api('/api/history')).status,401)
    const signup=await api('/api/auth/signup','POST',{fullName:'Test Student',email:'student@example.com',password:'example123'})
    assert.equal(signup.status,200)
    assert.match(signup.cookie, /^qm_session_v2=[0-9a-f]{64}$/)
    assert.match(signup.setCookie, /; HttpOnly; SameSite=Lax; Path=\/;/)
    assert.deepEqual((await api('/api/auth/me')).data,{user:null,sessionStatus:'missing-cookie'})
    assert.deepEqual((await api('/api/auth/me','GET',undefined,'qm_session_v2='+'a'.repeat(64))).data,{user:null,sessionStatus:'unknown-session'})
    assert.equal((await api('/api/auth/me','GET',undefined,signup.cookie.replace('qm_session_v2','qm_session'))).data.user,null)
    assert.equal(signup.data.user.email,'student@example.com')
    assert.ok(!('password_hash' in signup.data.user))
    assert.equal((await api('/api/auth/signup','POST',{fullName:'Test Student',email:'student@example.com',password:'example123'})).status,409)
    const second=await api('/api/auth/signup','POST',{fullName:'Another Student',email:'other@example.com',password:'example123'})
    const login=await api('/api/auth/login','POST',{email:'student@example.com',password:'example123'})
    assert.equal(login.data.user.id,signup.data.user.id)
    const cookie=login.cookie
    assert.equal((await api('/api/handler?__qm_route=auth/me','GET',undefined,'qm_session=old; '+cookie)).data.user.email,'student@example.com')
    assert.equal((await api('/api/auth/me','GET',undefined,cookie)).data.user.email,'student@example.com')
    assert.equal((await api('/api/auth/me','GET',undefined,cookie)).data.sessionStatus,'active')
    const custom={question:'What is 2 + 2?',category:'math',difficulty:'easy',options:[{opt:'4',isCorrect:true},{opt:'5',isCorrect:false}]}
    const created=await api('/api/custom','POST',custom,cookie)
    assert.equal(created.status,200)
    const question=created.data.customQuestions[0]
    assert.ok(question.isCustom)
    assert.equal((await api('/api/deck','GET',undefined,second.cookie)).data.customQuestions.length,0)
    assert.equal((await api('/api/cart','POST',{question},cookie)).data.studyCart.length,1)
    const collection=await api('/api/collections','POST',{title:'My quiz',questionIds:[question.id]},cookie)
    assert.ok(collection.data.id)
    assert.equal((await api('/api/collections','GET',undefined,cookie)).data.items.length,1)
    const run=randomUUID()
    const start=await api('/api/attempts','POST',{id:run,category:'math',title:'My quiz',mode:'CUSTOM',difficulty:'easy',questions:[question]},cookie)
    assert.equal(start.status,200)
    const mapped=start.data.questions[0]
    assert.equal((await api('/api/attempts/'+run+'/submit','POST',{answers:[]},second.cookie)).status,404)
    const result=await api('/api/attempts/'+run+'/submit','POST',{answers:[{questionId:mapped.questionId,optionNo:mapped.optionNos[0],offset:0,secondsUsed:0}]},cookie)
    assert.equal(result.data.percentage,100)
    assert.deepEqual(result.data.sources,['CUSTOM'])
    assert.equal((await api('/api/history','GET',undefined,cookie)).data.length,1)
    const online = { id:'api-test', source:'Open Trivia Database API', question:'Which is a planet?',
      category:'Science & Nature', difficulty:'easy', options:[{opt:'Mars',isCorrect:true},{opt:'Sun',isCorrect:false}] }
    const liveRun = randomUUID()
    const liveStart = await api('/api/attempts','POST',{id:liveRun,category:'Science & Nature',title:'Science & Nature',mode:'ONLINE',difficulty:'easy',questions:[online]},cookie)
    assert.equal(liveStart.status,200)
    assert.equal('source' in liveStart.data.questions[0], false)
    const liveResult = await api('/api/attempts/'+liveRun+'/submit','POST',{answers:[]},cookie)
    assert.deepEqual(liveResult.data.sources,['OPENTDB'])
    // Existing snapshots lack source: history must recover it without exposing the snapshot.
    delete tables.qm_attempts.find(row => row.run_id === liveRun).snapshot[0].source
    const oldResult = (await api('/api/history','GET',undefined,cookie)).data.find(row => row.id === liveRun)
    assert.deepEqual(oldResult.sources,['OPENTDB'])
    assert.equal('snapshot' in oldResult,false)
    assert.equal((await api('/api/history','GET',undefined,second.cookie)).data.length,0)
    assert.equal((await api('/api/custom/'+question.id,'DELETE',undefined,cookie)).data.customQuestions.length,0)
    assert.equal((await api('/api/history','DELETE',undefined,cookie)).data.length,0)
    const signedOut=await api('/api/auth/logout','POST',undefined,cookie)
    assert.match(signedOut.setCookie, /^qm_session_v2=; HttpOnly; SameSite=Lax; Path=\/; Max-Age=0/)
    assert.equal((await api('/api/auth/me','GET',undefined,cookie)).data.user,null)
  } finally {
    globalThis.fetch=original
    for (const [i,key] of ['SUPABASE_URL','SUPABASE_SECRET_KEY'].entries()) {
      if(prior[i]===undefined) delete process.env[key];else process.env[key]=prior[i]
    }
  }
})

test('Supabase configuration accepts the Data API URL and reports setup errors safely', async () => {
  const prior = [process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY]
  const original = globalThis.fetch
  try {
    process.env.SUPABASE_URL = ' https://example.supabase.co/rest/v1/ '
    process.env.SUPABASE_SECRET_KEY = ' sb_secret_test '
    globalThis.fetch = async (url, options) => {
      assert.equal(url.href, 'https://example.supabase.co/rest/v1/qm_learners')
      assert.equal(options.headers.apikey, 'sb_secret_test')
      return Response.json([])
    }
    assert.deepEqual(await data('qm_learners'), [])
    globalThis.fetch = async () => Response.json({code:'PGRST205'}, {status:404})
    await assert.rejects(data('qm_learners'), /tables are missing/)
    globalThis.fetch = async () => Response.json({}, {status:401})
    await assert.rejects(data('qm_learners'), /rejected the API key/)
    process.env.SUPABASE_SECRET_KEY = 'sb_publishable_test'
    await assert.rejects(data('qm_learners'), /not the publishable key/)
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
    process.env.SUPABASE_URL = 'https://supabase.com/dashboard/project/example'
    await assert.rejects(data('qm_learners'), /must be the project URL/)
  } finally {
    globalThis.fetch = original
    for (const [i,key] of ['SUPABASE_URL','SUPABASE_SECRET_KEY'].entries()) {
      if (prior[i] === undefined) delete process.env[key]; else process.env[key] = prior[i]
    }
  }
})
