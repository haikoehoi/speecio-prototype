import React, { useState } from 'react'
import {
  Search, Ellipsis, CircleAlert, Play, Pause, FolderPlus, Pencil, Trash2,
  Download, ArrowLeft, RotateCcw, RotateCw,
} from 'lucide-react'
import { useApp } from '../App.jsx'
import {
  Button, IconBtn, Popover, MenuItem, FilterSelect, usePlayer, Track, fmt, toast, Checkbox,
} from '../ui.jsx'
import { ConfirmModal, RenameModal, CreateContentFlow } from '../modals.jsx'
import { OVERVIEW, TRANSCRIPT } from '../data.js'

/* ---------------- Audio row (used everywhere) ---------------- */
export function AudioRow({ audio, actions, checkbox, checked, onCheck, onOpen }) {
  const { nav, deleteAudio, renameAudio } = useApp()
  const p = usePlayer(audio.duration)
  const [confirm, setConfirm] = useState(false)
  const [rename, setRename] = useState(false)
  const [flow, setFlow] = useState(false)
  const app = useApp()

  return (
    <div className={`row-card ${checked ? 'selected' : ''}`}>
      <div className="row-top">
        {checkbox && (
          <button onClick={() => onCheck(audio.id)} style={{ display: 'inline-flex' }} aria-label="Select audio">
            <Checkbox on={checked} />
          </button>
        )}
        <span className="row-date">{audio.date}</span>
        <span className="row-title" style={onOpen ? { cursor: 'pointer' } : undefined}
          onClick={() => onOpen?.(audio)}>
          <span>{audio.title}</span>
          {audio.alarm && <span className="alarm" title="Transcription needs review"><CircleAlert size={15} /></span>}
        </span>
        <span style={{ marginLeft: 'auto' }} />
        {actions && <span className="hover-actions">{actions(audio)}</span>}
        <Popover
          trigger={(toggle) => <IconBtn icon={Ellipsis} label="More options" onClick={toggle} />}
        >
          {(close) => (
            <>
              <MenuItem icon={FolderPlus} onClick={() => { setFlow(true); close() }}>Create project from audio</MenuItem>
              <MenuItem icon={Pencil} onClick={() => { setRename(true); close() }}>Rename</MenuItem>
              <MenuItem icon={Download} onClick={() => { toast('Download started', audio.title); close() }}>Download</MenuItem>
              <div className="menu-sep" />
              <MenuItem icon={Trash2} danger onClick={() => { setConfirm(true); close() }}>Delete</MenuItem>
            </>
          )}
        </Popover>
      </div>
      <div className="row-player">
        <button className="play-btn" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
          {p.playing ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} />}
        </button>
        <Track pos={p.pos} total={p.total} onSeek={p.seek} />
        <span className="time">{fmt(p.pos)} / {audio.duration}</span>
        <button className="speed-btn" onClick={p.cycleSpeed}>{p.speed}×</button>
      </div>

      <ConfirmModal open={confirm} onClose={() => setConfirm(false)}
        title="Delete audio?" text={`“${audio.title}” and its transcription will be permanently deleted.`}
        onConfirm={() => deleteAudio(audio.id)} />
      <RenameModal open={rename} onClose={() => setRename(false)}
        title="Rename audio" initial={audio.title} onSave={(v) => renameAudio(audio.id, v)} />
      <CreateContentFlow open={flow} onClose={() => setFlow(false)}
        onDone={(types, params) => {
          const id = app.createProject({ name: audio.title, audioIds: [audio.id], types, params })
          nav('project', { id })
          toast('Project created', 'Generation started')
        }} />
    </div>
  )
}

/* ---------------- Uploaded Audio screen ---------------- */
const SOURCE_LABEL = { upload: 'Upload', plugin: 'Plugin', speak: 'Speak', link: 'Link' }

export default function UploadedAudio() {
  const { state, nav } = useApp()
  const [q, setQ] = useState('')
  const [source, setSource] = useState('All')
  const [date, setDate] = useState('All Time')

  const list = state.audios.filter((a) =>
    a.title.toLowerCase().includes(q.toLowerCase()) &&
    (source === 'All' || SOURCE_LABEL[a.source] === source))

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Uploaded Audio</h1>
        <div className="page-actions">
          <Button variant="dark" icon={Pencil} onClick={() => nav('createProject')}>Create Project</Button>
        </div>
      </div>

      <div className="filters-row">
        <label className="search">
          <Search />
          <input placeholder="Audio name…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <span style={{ flex: 1 }} />
        <FilterSelect label="Source" value={source} options={['All', 'Upload', 'Plugin', 'Speak', 'Link']} onChange={setSource} />
        <FilterSelect label="Date" value={date} options={['All Time', 'Last 7 days', 'Last 30 days', 'This year']} onChange={setDate} />
      </div>

      <div className="recent-list">
        {list.map((a) => (
          <AudioRow key={a.id} audio={a} onOpen={() => nav('audioPage', { id: a.id })} />
        ))}
        {list.length === 0 && (
          <div className="empty-state">
            <h3>No audio found</h3>
            Try a different search or upload a new file from the homepage
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- Audio page ---------------- */
export function AudioPage({ id }) {
  const { state, nav } = useApp()
  const audio = state.audios.find((a) => a.id === id)
  const [flow, setFlow] = useState(false)
  const app = useApp()
  const p = usePlayer(audio?.duration || '1:00:00')

  if (!audio) return <div className="page"><div className="empty-state">Audio not found</div></div>

  return (
    <div className="page">
      <button className="back-link" onClick={() => nav('audio')}><ArrowLeft />Uploaded Audio</button>
      <div className="page-head" style={{ marginTop: 8 }}>
        <h1 className="page-title">{audio.title}</h1>
        <Button variant="dark" onClick={() => setFlow(true)}>Create Content</Button>
      </div>

      <div className="player-card">
        <IconBtn icon={RotateCcw} label="Back 15s" onClick={() => p.seek(Math.max(0, (p.pos - 15) / p.total))} />
        <button className="play-btn" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
          {p.playing ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} />}
        </button>
        <IconBtn icon={RotateCw} label="Forward 15s" onClick={() => p.seek(Math.min(1, (p.pos + 15) / p.total))} />
        <Track pos={p.pos} total={p.total} onSeek={p.seek} />
        <span className="time">{fmt(p.pos)} / {audio.duration}</span>
        <button className="speed-btn" onClick={p.cycleSpeed}>{p.speed}×</button>
      </div>

      <div className="audio-columns">
        <div className="overview-block">
          <h4>Overview</h4>
          <ul>
            {OVERVIEW.map(([t, d]) => (
              <li key={t}><b>{t}:</b> {d}</li>
            ))}
          </ul>
          <h4>Notes</h4>
          {OVERVIEW.slice(0, 3).map(([t, d]) => (
            <div key={t} style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 500, marginBottom: 4 }}>{t}</div>
              <div style={{ color: 'var(--label-2)', lineHeight: 1.55, fontSize: 14 }}>{d}</div>
            </div>
          ))}
        </div>
        <div className="transcript-card">
          <h4>Transcript</h4>
          {TRANSCRIPT.map((t, i) => (
            <div className="tr-item" key={i}>
              <div className="sp">{t.speaker}<span className="ts" onClick={() => p.seek(0.05 * i)}>{t.t}</span></div>
              <p>{t.text}</p>
            </div>
          ))}
        </div>
      </div>

      <CreateContentFlow open={flow} onClose={() => setFlow(false)}
        onDone={(types, params) => {
          const pid = app.createProject({ name: audio.title, audioIds: [audio.id], types, params })
          nav('project', { id: pid })
          toast('Project created', 'Generation started')
        }} />
    </div>
  )
}
