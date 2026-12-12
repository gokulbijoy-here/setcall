import { useEffect, useState } from 'react'
import { LayoutGrid, Clapperboard, Settings, Plus, Pencil, Trash2, Printer, Share2 } from 'lucide-react'

const KEY = 'setcall-v1'
const EMPTY = { info: {}, scenes: [], crew: [] }
const INFO = [['film','Production / film name','text',1],['date','Shoot date','date',1],['location','Shooting location','text',1],['address','Location address','text',1],['call','General crew call','time',1],['director','Director','text'],['contact','Production contact','text']]
const SCENE = [['number','Scene number','text',1],['desc','Short description','text',1],['time','Shooting time','time',1]]
const CREW = [['name','Name','text',1],['role','Role','text',1],['time','Call time','time'],['phone','Phone','tel']]

const load = () => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) } } catch { return EMPTY } }
const fmtTime = t => t ? new Date(`2000-01-01T${t}`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''
const fmtDate = d => d ? new Date(d + 'T00:00').toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''
const show = (type, v) => type === 'time' ? fmtTime(v) : type === 'date' ? fmtDate(v) : v

function Field({ f: [key, label, type, req], value, onChange }) {
  return <label className="text-sm text-muted">{label}{req ? ' *' : ''}
    <input className="input" type={type} value={value || ''} onChange={e => onChange(key, e.target.value)} />
  </label>
}

function ListEditor({ title, noun, fields, items, onChange }) {
  const [draft, setDraft] = useState({})
  const [error, setError] = useState('')
  const set = (k, v) => setDraft(d => ({ ...d, [k]: v }))
  const reset = () => { setDraft({}); setError('') }
  const submit = e => {
    e.preventDefault()
    const missing = fields.filter(f => f[3] && !draft[f[0]]?.trim()).map(f => f[1])
    if (missing.length) return setError(`Add: ${missing.join(', ')}`)
    if (draft.number && items.some(i => i.id !== draft.id && i.number?.trim() === draft.number.trim()))
      return setError(`Scene ${draft.number} already exists.`)
    onChange(draft.id ? items.map(i => i.id === draft.id ? draft : i) : [...items, { ...draft, id: Date.now() }])
    reset()
  }
  return <section className="card">
    <h2 className="font-semibold mb-3">{title}</h2>
    <form onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-3">
      {fields.map(f => <Field key={f[0]} f={f} value={draft[f[0]]} onChange={set} />)}
      {error && <p role="alert" className="sm:col-span-2 text-sm text-danger">{error}</p>}
      <div className="sm:col-span-2 flex gap-2">
        <button className="btn primary"><Plus size={16} />{draft.id ? 'Save' : 'Add'} {noun}</button>
        {draft.id && <button type="button" className="btn" onClick={reset}>Cancel</button>}
      </div>
    </form>
    <ul className="mt-3 divide-y divide-line">
      {items.map(i => <li key={i.id} className="flex items-center gap-2 py-2">
        <span className="flex-1 min-w-0 break-words text-sm">{fields.slice(0, 3).map(f => show(f[2], i[f[0]])).filter(Boolean).join(', ')}</span>
        <button className="btn" aria-label={`Edit ${noun}`} onClick={() => { setDraft(i); setError('') }}><Pencil size={14} /></button>
        <button className="btn text-danger" aria-label={`Delete ${noun}`} onClick={() => { if (draft.id === i.id) reset(); onChange(items.filter(x => x.id !== i.id)) }}><Trash2 size={14} /></button>
      </li>)}
    </ul>
  </section>
}

function InfoCard({ info }) {
  return <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    {INFO.slice(1).map(([k, label, type]) => info[k] && <div key={k}>
      <dt className="text-xs text-muted">{label}</dt><dd className="font-semibold break-words">{show(type, info[k])}</dd>
    </div>)}
  </dl>
}

function Sheet({ info, scenes, crew }) {
  return <article className="sheet card !p-0 overflow-hidden">
    <div className="slate" />
    <div className="p-5 space-y-5">
      <header><h2 className="text-2xl font-extrabold break-words">{info.film || 'Untitled production'}</h2><p className="text-muted">Daily call sheet</p></header>
      <InfoCard info={info} />
      <div><h3 className="font-semibold border-b-2 border-ink pb-1">Scenes</h3>
        <table className="w-full table-fixed text-sm"><tbody>
          {scenes.map(s => <tr key={s.id} className="border-b border-line align-top">
            <td className="w-20 py-2 font-semibold">{fmtTime(s.time)}</td><td className="w-14 py-2 break-words">{s.number}</td><td className="py-2 break-words">{s.desc}</td>
          </tr>)}
        </tbody></table>
        {!scenes.length && <p className="text-sm text-muted py-2">No scenes yet.</p>}
      </div>
      <div><h3 className="font-semibold border-b-2 border-ink pb-1">Crew</h3>
        {crew.map(c => <div key={c.id} className="flex justify-between gap-3 py-2 border-b border-line text-sm">
          <span className="min-w-0 break-words"><b>{c.name}</b>, {c.role}{c.phone && <span className="block text-muted">{c.phone}</span>}</span>
          <span className="font-semibold whitespace-nowrap">{fmtTime(c.time || info.call)}</span>
        </div>)}
        {!crew.length && <p className="text-sm text-muted py-2">No crew yet.</p>}
      </div>
    </div>
  </article>
}

export default function App() {
  const [data, setData] = useState(load)
  const [page, setPage] = useState('Overview')
  const [notice, setNotice] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); setSaveFailed(false) } catch { setSaveFailed(true) } }, [data])

  const { info, crew } = data
  const scenes = [...data.scenes].sort((a, b) => a.time.localeCompare(b.time))
  const update = (k, v) => setData(d => ({ ...d, [k]: v }))
  const missing = INFO.filter(f => f[3] && !info[f[0]]?.trim()).map(f => f[1])

  const share = async () => {
    const text = [`${info.film} — call sheet`, ...INFO.slice(1).filter(f => info[f[0]]).map(f => `${f[1]}: ${show(f[2], info[f[0]])}`),
      '', 'Scenes', ...scenes.map(s => `${fmtTime(s.time)}  Sc ${s.number}: ${s.desc}`),
      '', 'Crew', ...crew.map(c => `${fmtTime(c.time || info.call)}  ${c.name} (${c.role}) ${c.phone || ''}`)].join('\n')
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); setNotice('Call sheet copied.') }
    } catch (e) { if (e.name !== 'AbortError') setNotice('Could not share. Use Print / Save PDF instead.') }
  }

  const nav = [['Overview', LayoutGrid], ['My Call Sheet', Clapperboard], ['Settings', Settings]]
  return <div className="min-h-screen md:flex font-sans">
    <aside className="print:hidden bg-white border-b md:border-b-0 md:border-r border-line p-3 md:p-5 md:w-56 md:h-screen md:sticky md:top-0 flex flex-col shrink-0">
      <b className="text-lg font-extrabold mb-3 md:mb-8"><span className="inline-block w-3 h-3 bg-accent mr-2" />SETCALL</b>
      <nav className="flex flex-wrap md:flex-col gap-1">
        {nav.map(([name, Icon]) => <button key={name} onClick={() => setPage(name)} className={`btn !border-0 ${page === name ? '!bg-accent/25' : ''}`}><Icon size={16} />{name}</button>)}
      </nav>
      <p className="hidden md:block mt-auto text-xs text-muted">Made for independent filmmakers</p>
    </aside>
    <main className="flex-1 min-w-0 p-4 md:p-8 space-y-5 max-w-6xl">
      <header className="print:hidden flex flex-wrap justify-between items-end gap-3">
        <div><h1 className="text-2xl font-extrabold">Good morning, filmmaker.</h1><p className="text-muted">Plan your shoot day, keep your crew in sync.</p></div>
        <button className="btn primary" onClick={() => setPage('My Call Sheet')}><Plus size={16} />Create Call Sheet</button>
      </header>
      {saveFailed && <p role="alert" className="text-danger text-sm">Your browser blocked saving. Changes will be lost on reload.</p>}

      {page === 'Overview' && <>
        <p className="text-muted italic">Every crew member. Every scene. Right on time.</p>
        <section className="card"><h2 className="text-xl font-semibold mb-3">{info.film || 'No shoot planned yet'}</h2>
          {info.film ? <InfoCard info={info} /> : <p className="text-muted">Select Create Call Sheet to add your first shoot day.</p>}
        </section>
        <div className="grid grid-cols-2 gap-4">
          <div className="card"><b className="text-3xl">{scenes.length}</b><p className="text-muted">Scenes</p></div>
          <div className="card"><b className="text-3xl">{crew.length}</b><p className="text-muted">Crew</p></div>
        </div>
      </>}

      {page === 'My Call Sheet' && <div className="grid xl:grid-cols-2 gap-5 items-start print:block">
        <div className="print:hidden space-y-5">
          <section className="card"><h2 className="font-semibold mb-3">Shoot information</h2>
            <div className="grid sm:grid-cols-2 gap-3">{INFO.map(f => <Field key={f[0]} f={f} value={info[f[0]]} onChange={(k, v) => update('info', { ...info, [k]: v })} />)}</div>
          </section>
          <ListEditor title="Scenes" noun="scene" fields={SCENE} items={scenes} onChange={v => update('scenes', v)} />
          <ListEditor title="Crew" noun="crew member" fields={CREW} items={crew} onChange={v => update('crew', v)} />
        </div>
        <div className="space-y-3">
          <div className="print:hidden flex flex-wrap gap-2">
            <button className="btn primary" disabled={!!missing.length} onClick={() => window.print()}><Printer size={16} />Print / Save PDF</button>
            <button className="btn" disabled={!!missing.length} onClick={share}><Share2 size={16} />Share</button>
          </div>
          {missing.length > 0 && <p className="print:hidden text-sm text-muted">To print or share, add: {missing.join(', ')}.</p>}
          <p role="status" className="print:hidden text-sm text-ok">{notice}</p>
          <Sheet info={info} scenes={scenes} crew={crew} />
        </div>
      </div>}

      {page === 'Settings' && <section className="card"><h2 className="font-semibold">Your data</h2>
        <p className="text-sm text-muted my-3">Everything is stored only in this browser.</p>
        {notice === 'confirm'
          ? <div className="flex gap-2"><button className="btn text-danger" onClick={() => { setData(EMPTY); setNotice('') }}>Yes, delete everything</button><button className="btn" onClick={() => setNotice('')}>Keep it</button></div>
          : <button className="btn text-danger" onClick={() => setNotice('confirm')}><Trash2 size={16} />Clear call sheet</button>}
      </section>}
    </main>
  </div>
}
