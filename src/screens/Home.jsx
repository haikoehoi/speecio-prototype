import React, { useEffect, useRef, useState } from 'react'
import { Mic, Pause, Play, X, CircleAlert, FileAudio, Check, Users } from 'lucide-react'
import { Button, Segmented, Checkbox, toast } from '../ui.jsx'
import { useApp } from '../App.jsx'
import { CreateContentFlow } from '../modals.jsx'
import { AudioRow } from './Audio.jsx'
import { PLUGIN_MEETINGS, uid } from '../data.js'
import { fmt } from '../ui.jsx'

const TABS = ['Upload', 'Plugin', 'Speak', 'Link']

/* ---------------- shared: simulated file upload ---------------- */
export function useUploadSim() {
  const [items, setItems] = useState([]) // {id, name, size, progress, status}
  const timers = useRef({})

  useEffect(() => () => Object.values(timers.current).forEach(clearInterval), [])

  const start = (names) => {
    names.forEach((name, idx) => {
      const id = uid()
      const fail = name.toLowerCase().includes('error')
      const size = `${(8 + Math.random() * 40).toFixed(1)} MB`
      setItems((arr) => [...arr, { id, name, size, progress: 0, status: 'uploading' }])
      let prog = 0
      timers.current[id] = setInterval(() => {
        // progress lives outside the state updater so the updater stays pure
        // (StrictMode double-invokes updaters — side effects inside them misfire)
        prog += 8 + Math.random() * 14
        const status = fail && prog > 55 ? 'error' : prog >= 100 ? 'done' : 'uploading'
        if (status !== 'uploading') clearInterval(timers.current[id])
        const p = status === 'error' ? 55 : Math.min(100, prog)
        setItems((arr) => arr.map((it) => (it.id === id ? { ...it, progress: p, status } : it)))
      }, 260 + idx * 60)
    })
  }
  const remove = (id) => {
    clearInterval(timers.current[id])
    setItems((arr) => arr.filter((x) => x.id !== id))
  }
  const retry = (id) => {
    const it = items.find((x) => x.id === id)
    if (!it) return
    remove(id)
    start([it.name.replace(/error/i, 'meeting')])
  }
  const reset = () => { Object.values(timers.current).forEach(clearInterval); setItems([]) }
  const ready = items.length > 0 && items.every((i) => i.status === 'done')
  return { items, start, remove, retry, reset, ready }
}

export function UploadZone({ sim, compact }) {
  const [drag, setDrag] = useState(false)
  const inputRef = useRef(null)
  const fakeNames = ['Weekly sync recording.mp3', 'Customer call — Alta Labs.m4a', 'Strategy session.wav']
  const pick = () => {
    // simulate a picked file
    const name = fakeNames[Math.floor(Math.random() * fakeNames.length)]
    sim.start([name])
  }
  return (
    <>
      <div
        className={`dropzone ${drag ? 'drag' : ''}`}
        style={compact ? { padding: '32px 24px' } : undefined}
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault(); setDrag(false)
          const files = [...e.dataTransfer.files].map((f) => f.name)
          sim.start(files.length ? files : ['Dropped recording.mp3'])
        }}
      >
        <h3>Drag & Drop</h3>
        <div className="formats">MP3, MP4, M4A, MOV, AAC, WAV, OGG, OPUS, MPEG, WMA, WMV</div>
        <div className="or">or</div>
        <Button variant="white" onClick={pick}>Browse Files</Button>
        <input ref={inputRef} type="file" hidden />
      </div>
      {sim.items.map((it) => (
        <div key={it.id} className={`upload-item ${it.status === 'error' ? 'error' : ''}`}>
          {it.status === 'error'
            ? <CircleAlert size={20} color="var(--red)" />
            : it.status === 'done'
              ? <Check size={20} color="#16b364" />
              : <FileAudio size={20} color="var(--label-2)" />}
          <div className="meta">
            <div className="name">{it.name}</div>
            <div className="sub">
              {it.status === 'error' ? 'Upload failed — unsupported format or network error'
                : it.status === 'done' ? it.size
                : `${it.size} · ${Math.round(it.progress)}%`}
            </div>
          </div>
          {it.status === 'uploading' && <div className="progress" style={{ maxWidth: 160 }}><div className="bar" style={{ width: `${it.progress}%` }} /></div>}
          {it.status === 'error' && <Button size="sm" variant="grey" onClick={() => sim.retry(it.id)}>Retry</Button>}
          <button className="icon-btn" onClick={() => sim.remove(it.id)} aria-label="Remove"><X size={15} /></button>
        </div>
      ))}
    </>
  )
}

/* ---------------- Speak tab ---------------- */
function SpeakTab({ onRecorded }) {
  const [phase, setPhase] = useState('idle') // idle | rec | paused | done
  const [sec, setSec] = useState(0)
  useEffect(() => {
    if (phase !== 'rec') return
    const iv = setInterval(() => setSec((s) => s + 1), 1000)
    return () => clearInterval(iv)
  }, [phase])

  const stop = () => {
    setPhase('done')
    onRecorded(sec)
  }

  if (phase === 'done') {
    return (
      <div className="speak-stage fade-in">
        <Check size={32} color="#16b364" />
        <div style={{ fontWeight: 500 }}>Recording saved</div>
        <div className="rec-hint">“New recording” was added — press Next Step to continue</div>
        <Button variant="ghost" onClick={() => { setPhase('idle'); setSec(0) }}>Record again</Button>
      </div>
    )
  }

  return (
    <div className="speak-stage">
      {phase !== 'idle' && <div className="rec-timer">{fmt(sec)}</div>}
      {phase === 'rec' ? <RecBarsLive /> : phase === 'paused' ? <div className="rec-hint">Paused</div> : null}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {phase === 'idle' && (
          <button className="rec-btn" onClick={() => setPhase('rec')} aria-label="Start recording">
            <Mic size={24} />
          </button>
        )}
        {(phase === 'rec' || phase === 'paused') && (
          <>
            <button className={`rec-btn ${phase === 'rec' ? 'recording' : ''}`}
              onClick={() => setPhase(phase === 'rec' ? 'paused' : 'rec')}
              aria-label={phase === 'rec' ? 'Pause' : 'Resume'}>
              {phase === 'rec' ? <Pause size={22} fill="currentColor" strokeWidth={0} /> : <Play size={22} fill="currentColor" strokeWidth={0} />}
            </button>
            <Button variant="dark" onClick={stop} disabled={sec < 2}>Done</Button>
          </>
        )}
      </div>
      {phase === 'idle' && <div className="rec-hint">Tap to start speaking — we'll turn it into content</div>}
    </div>
  )
}

function RecBarsLive() {
  return (
    <div className="rec-bars">
      {Array.from({ length: 28 }).map((_, i) => (
        <i key={i} style={{
          height: `${25 + ((i * 37) % 70)}%`,
          animationDelay: `${(i % 9) * 0.1}s`,
          animationDuration: `${0.7 + (i % 5) * 0.12}s`,
        }} />
      ))}
    </div>
  )
}

/* ---------------- Link tab ---------------- */
function LinkTab({ value, setValue, error, setError }) {
  return (
    <div className="speak-stage" style={{ justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        <input
          className={`input ${error ? 'error' : ''}`}
          placeholder="Paste a link to your recording (Zoom, Meet, Loom…)"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            if (error) setError(false)
          }}
          onBlur={() => {
            if (value && !/^https?:\/\/\S+\.\S+/.test(value)) setError(true)
          }}
        />
        {error && (
          <div className="field-error">
            <CircleAlert size={14} />
            This doesn't look like a valid link. Try a URL starting with https://
          </div>
        )}
        {!error && value && /^https?:\/\/\S+\.\S+/.test(value) && (
          <div className="field-error" style={{ color: '#16b364' }}>
            <Check size={14} /> Link looks good
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- Plugin tab ---------------- */
function PluginTab({ selected, setSelected }) {
  const { state, installPlugin } = useApp()
  if (!state.pluginInstalled) {
    return (
      <div className="plugin-stage">
        <div className="plugin-empty">
          <Users size={28} strokeWidth={1.5} color="var(--label-2)" />
          <p>Install the Chrome plugin to automatically capture your Google&nbsp;Meet and Zoom calls — they'll appear here right after the meeting ends.</p>
          <Button variant="dark" onClick={installPlugin}>Install Chrome Plugin</Button>
        </div>
      </div>
    )
  }
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  return (
    <div className="plugin-stage" style={{ justifyContent: 'flex-start' }}>
      <div style={{ fontSize: 13, color: 'var(--label-3)', marginBottom: 10 }}>Recent meetings from your plugin</div>
      {PLUGIN_MEETINGS.map((m, i) => (
        <div key={m.id} className="meeting-row" style={{ animationDelay: `${i * 50}ms` }} onClick={() => toggle(m.id)}>
          <Checkbox on={selected.includes(m.id)} />
          <div className="mt">
            <div className="t">{m.title}</div>
            <div className="d">{m.date} · {m.duration}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------------- Home ---------------- */
export default function Home() {
  const { state, nav, addAudio, createProject } = useApp()
  const [tab, setTab] = useState('Upload')
  const sim = useUploadSim()
  const [link, setLink] = useState('')
  const [linkErr, setLinkErr] = useState(false)
  const [meetings, setMeetings] = useState([])
  const [recordedSec, setRecordedSec] = useState(0)
  const [flowOpen, setFlowOpen] = useState(false)

  const linkOk = /^https?:\/\/\S+\.\S+/.test(link)
  const canNext =
    (tab === 'Upload' && sim.ready) ||
    (tab === 'Link' && linkOk) ||
    (tab === 'Plugin' && meetings.length > 0) ||
    (tab === 'Speak' && recordedSec > 0)

  const nowStr = () => {
    const d = new Date(); const p = (n) => String(n).padStart(2, '0')
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`
  }

  const handleCreate = (types, params) => {
    // register source audio(s)
    const audios = []
    if (tab === 'Upload') sim.items.forEach((f) => audios.push({ title: f.name.replace(/\.\w+$/, ''), date: nowStr(), duration: '1:02:30', source: 'upload' }))
    if (tab === 'Speak') audios.push({ title: 'New recording', date: nowStr(), duration: fmt(recordedSec), source: 'speak' })
    if (tab === 'Link') audios.push({ title: 'Imported from link', date: nowStr(), duration: '0:48:12', source: 'link' })
    if (tab === 'Plugin') PLUGIN_MEETINGS.filter((m) => meetings.includes(m.id)).forEach((m) => audios.push({ title: m.title, date: nowStr(), duration: `0:${m.duration}`, source: 'plugin' }))
    audios.forEach(addAudio)

    const name = audios[0]?.title || 'New project'
    const id = createProject({ name, types, params })
    sim.reset(); setLink(''); setMeetings([]); setRecordedSec(0)
    nav('project', { id })
    toast('Project created', 'Generation started — watch the progress')
  }

  const recentProjects = state.projects.slice(0, 4)
  const recentAudios = state.audios.slice(0, 4)
  const recent = [...recentAudios.map((a) => ({ kind: 'audio', item: a, date: a.date })),
    ...recentProjects.map((p) => ({ kind: 'project', item: p, date: p.lastModified }))]
    .sort((a, b) => parseDate(b.date) - parseDate(a.date)).slice(0, 8)

  return (
    <div className="home-wrap">
      <div className="home-bg" />
      <div className="home-page">
        <div className="hero-card">
          <h1>Create New Project</h1>
          <div className="hero-tabs">
            <Segmented options={TABS} value={tab} onChange={setTab} />
          </div>
          <div key={tab} className="fade-in">
            {tab === 'Upload' && <UploadZone sim={sim} />}
            {tab === 'Plugin' && <PluginTab selected={meetings} setSelected={setMeetings} />}
            {tab === 'Speak' && <SpeakTab onRecorded={setRecordedSec} />}
            {tab === 'Link' && <LinkTab value={link} setValue={setLink} error={linkErr} setError={setLinkErr} />}
          </div>
          <div className="hero-foot">
            <Button variant="dark" size="lg" disabled={!canNext} onClick={() => setFlowOpen(true)}>
              Next Step
            </Button>
          </div>
        </div>

        <div className="recent-card">
          <h2>Recent</h2>
          <div className="recent-list">
            {recent.map((r) =>
              r.kind === 'audio' ? (
                <AudioRow key={r.item.id} audio={r.item} />
              ) : (
                <div key={r.item.id} className="row-card clickable" onClick={() => nav('project', { id: r.item.id })}>
                  <div className="row-top">
                    <span className="row-date">{r.item.lastModified}</span>
                    <span className="row-title"><span>{r.item.name}</span></span>
                    <span style={{ marginLeft: 'auto', color: 'var(--label-3)', fontSize: 13 }}>
                      {r.item.contents.length} content · {r.item.audioIds.length} audio
                    </span>
                  </div>
                </div>
              ),
            )}
          </div>
          <div className="recent-foot">
            <Button variant="dark" onClick={() => nav('audio')}>Uploaded Files</Button>
            <Button variant="dark" onClick={() => nav('projects')}>Projects</Button>
          </div>
        </div>
      </div>

      <CreateContentFlow open={flowOpen} onClose={() => setFlowOpen(false)} onDone={handleCreate} />
    </div>
  )
}

function parseDate(s) {
  const m = /(\d{2})\.(\d{2})\.(\d{4}),?\s*(\d{2}):(\d{2})/.exec(s)
  if (!m) return 0
  return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime()
}
