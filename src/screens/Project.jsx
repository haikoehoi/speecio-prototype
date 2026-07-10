import React, { useState } from 'react'
import { Ellipsis, Pencil, Trash2, Mic, Upload, LoaderCircle, ArrowLeft } from 'lucide-react'
import { useApp } from '../App.jsx'
import { Button, IconBtn, Popover, MenuItem, Segmented, GenWave, Modal, Checkbox, toast } from '../ui.jsx'
import { CreateContentFlow, ConfirmModal, RenameModal } from '../modals.jsx'
import { AudioRow, } from './Audio.jsx'
import { UploadZone, useUploadSim } from './Home.jsx'

const GRID = 'minmax(200px,2.2fr) 1.2fr 1.2fr 1.2fr 40px'

export default function ProjectPage({ id, tab: initialTab }) {
  const { state, nav, addContents, deleteContent, updateContent, addAudioToProject, addAudio } = useApp()
  const project = state.projects.find((p) => p.id === id)
  const [tab, setTab] = useState(initialTab || 'Content')
  const [flow, setFlow] = useState(false)
  const [addAudioOpen, setAddAudioOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [rename, setRename] = useState(null)

  if (!project) return <div className="page"><div className="empty-state">Project not found</div></div>

  const gens = state.generations.filter((g) => g.projectId === project.id)
  const active = gens[0]
  const waiting = gens.slice(1)
  const readyContents = project.contents.filter((c) => c.status === 'ready')
  const audios = state.audios.filter((a) => project.audioIds.includes(a.id))

  return (
    <div className="page">
      <button className="back-link" onClick={() => nav('projects')}><ArrowLeft />Projects</button>
      <div className="page-head" style={{ marginTop: 8 }}>
        <h1 className="page-title">{project.name}</h1>
        <div className="page-actions">
          <Button variant="dark" icon={Pencil} onClick={() => setFlow(true)}>Create Content</Button>
          <Button variant="dark" icon={Mic} onClick={() => setAddAudioOpen(true)}>Add Audio</Button>
          <Button variant="dark" icon={Upload} onClick={() => setUploadOpen(true)}>Upload New Audio</Button>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <Segmented options={['Content', 'Audio']} value={tab} onChange={setTab} />
      </div>

      {tab === 'Content' && (
        <div className="fade-in">
          {active && (
            <div className="gen-banner">
              <div className="top">
                <span className="eta">{Math.max(1, Math.round((100 - active.progress) / 8))} min left</span>
                <span className="status">Generating “{active.type}”…</span>
                <span className="pct">{Math.round(active.progress)}%</span>
              </div>
              <GenWave progress={active.progress} />
              <div className="hint">Don't want to wait?<br />We'll notify you when it's ready</div>
            </div>
          )}

          {waiting.length > 0 && (
            <>
              <div className="waiting-title">Waiting line</div>
              {waiting.map((g) => (
                <div className="row-card" key={g.id} style={{ marginBottom: 8 }}>
                  <div className="row-top">
                    <LoaderCircle size={16} className="spinner" color="var(--label-3)" />
                    <span className="row-title"><span>{g.title}</span></span>
                    <span style={{ marginLeft: 'auto', color: 'var(--label-3)', fontSize: 13 }}>{g.type}</span>
                  </div>
                </div>
              ))}
            </>
          )}

          {readyContents.length > 0 && (
            <div className="table" style={{ marginTop: active || waiting.length ? 24 : 0 }}>
              <div className="table-head" style={{ gridTemplateColumns: GRID }}>
                <span>Name</span><span>Content type</span><span>Last modified</span><span>Created</span><span />
              </div>
              {readyContents.map((c) => (
                <div key={c.id} className="table-row" style={{ gridTemplateColumns: GRID }}
                  onClick={() => nav('editor', { projectId: project.id, contentId: c.id })}>
                  <span className="cell-name">{c.title}</span>
                  <span className="cell-dim">{c.type}</span>
                  <span className="cell-dim">{c.lastModified}</span>
                  <span className="cell-dim">{c.created}</span>
                  <span onClick={(e) => e.stopPropagation()}>
                    <Popover trigger={(toggle) => <IconBtn icon={Ellipsis} label="More" onClick={toggle} />}>
                      {(close) => (
                        <>
                          <MenuItem icon={Pencil} onClick={() => { setRename(c); close() }}>Rename</MenuItem>
                          <div className="menu-sep" />
                          <MenuItem icon={Trash2} danger onClick={() => { setConfirm(c); close() }}>Delete</MenuItem>
                        </>
                      )}
                    </Popover>
                  </span>
                </div>
              ))}
            </div>
          )}

          {!active && !waiting.length && !readyContents.length && (
            <div className="empty-state">
              <h3>No content yet</h3>
              Press “Create Content” to generate your first piece
            </div>
          )}
        </div>
      )}

      {tab === 'Audio' && (
        <div className="recent-list fade-in">
          {audios.map((a) => (
            <AudioRow key={a.id} audio={a}
              onOpen={() => nav('audioPage', { id: a.id })}
              actions={() => (
                <>
                  <Button variant="mint" size="sm" onClick={() => nav('audioPage', { id: a.id })}>Transcription</Button>
                  <Button variant="mint" size="sm" onClick={() => nav('audioPage', { id: a.id })}>View Summary</Button>
                </>
              )} />
          ))}
          {audios.length === 0 && (
            <div className="empty-state">
              <h3>No audio in this project</h3>
              Add audio from your library or upload a new file
            </div>
          )}
        </div>
      )}

      <CreateContentFlow open={flow} onClose={() => setFlow(false)}
        onDone={(types, params) => { addContents(project.id, types, params); setTab('Content') }} />

      <AddAudioModal open={addAudioOpen} onClose={() => setAddAudioOpen(false)} project={project}
        onAdd={(ids) => { addAudioToProject(project.id, ids); setAddAudioOpen(false); setTab('Audio') }} />

      <UploadAudioModal open={uploadOpen} onClose={() => setUploadOpen(false)}
        onDone={(names) => {
          const nowStr = () => {
            const d = new Date(); const p = (n) => String(n).padStart(2, '0')
            return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`
          }
          // add to library and project
          names.forEach((n) => addAudio({ title: n.replace(/\.\w+$/, ''), date: nowStr(), duration: '0:58:20', source: 'upload' }))
          setUploadOpen(false); setTab('Audio')
          toast('Audio uploaded', `${names.length} file${names.length > 1 ? 's' : ''} added`)
        }} />

      <ConfirmModal open={!!confirm} onClose={() => setConfirm(null)}
        title="Delete content?" text={`“${confirm?.title}” will be permanently deleted.`}
        onConfirm={() => deleteContent(project.id, confirm.id)} />
      <RenameModal open={!!rename} onClose={() => setRename(null)}
        title="Rename content" initial={rename?.title}
        onSave={(v) => updateContent(project.id, rename.id, { title: v })} />
    </div>
  )
}

function AddAudioModal({ open, onClose, project, onAdd }) {
  const { state } = useApp()
  const [sel, setSel] = useState([])
  const available = state.audios.filter((a) => !project.audioIds.includes(a.id))
  return (
    <Modal open={open} onClose={onClose} width={640}>
      <div className="modal-head"><span className="modal-title">Add audio from library</span></div>
      <div className="modal-body">
        {available.map((a) => (
          <div key={a.id} className="check-row"
            onClick={() => setSel((s) => (s.includes(a.id) ? s.filter((x) => x !== a.id) : [...s, a.id]))}>
            <span className="label">
              {a.title}
              <span style={{ color: 'var(--label-3)', fontSize: 12, marginLeft: 10 }}>{a.date} · {a.duration}</span>
            </span>
            <Checkbox on={sel.includes(a.id)} />
          </div>
        ))}
        {available.length === 0 && <div className="empty-state" style={{ padding: '28px 0' }}>All your audio is already in this project</div>}
      </div>
      <div className="modal-foot" style={{ justifyContent: 'flex-end' }}>
        <Button variant="grey" onClick={onClose}>Cancel</Button>
        <Button variant="dark" disabled={!sel.length} onClick={() => { onAdd(sel); setSel([]) }}>
          Add{sel.length > 0 && ` (${sel.length})`}
        </Button>
      </div>
    </Modal>
  )
}

function UploadAudioModal({ open, onClose, onDone }) {
  const sim = useUploadSim()
  return (
    <Modal open={open} onClose={onClose} width={640}>
      <div className="modal-head"><span className="modal-title">Upload new audio</span></div>
      <div className="modal-body">
        <UploadZone sim={sim} compact />
      </div>
      <div className="modal-foot" style={{ justifyContent: 'flex-end' }}>
        <Button variant="grey" onClick={() => { sim.reset(); onClose() }}>Cancel</Button>
        <Button variant="dark" disabled={!sim.ready}
          onClick={() => { onDone(sim.items.map((i) => i.name)); sim.reset() }}>
          Add to project
        </Button>
      </div>
    </Modal>
  )
}
