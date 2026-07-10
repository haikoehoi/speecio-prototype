import React, { useMemo, useState } from 'react'
import { Search, Ellipsis, Pencil, Trash2, Merge, ArrowLeft, FolderOpen } from 'lucide-react'
import { useApp } from '../App.jsx'
import { Button, IconBtn, Popover, MenuItem, FilterSelect, Segmented, Checkbox, toast, fmt } from '../ui.jsx'
import { ConfirmModal, RenameModal, CreateContentFlow } from '../modals.jsx'
import { AudioRow } from './Audio.jsx'
import { UploadZone, useUploadSim } from './Home.jsx'

const GRID = 'minmax(200px,2.2fr) 1.2fr 1.2fr 0.6fr 0.6fr 40px'

export default function Projects() {
  const { state, nav, deleteProject, renameProject, mergeProjects } = useApp()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('Last Opened')
  const [mergeMode, setMergeMode] = useState(false)
  const [sel, setSel] = useState([])
  const [confirm, setConfirm] = useState(null)
  const [rename, setRename] = useState(null)

  const list = useMemo(() => {
    let l = state.projects.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
    if (sort === 'Name') l = [...l].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'Created') l = [...l].sort((a, b) => b.created.localeCompare(a.created))
    return l
  }, [state.projects, q, sort])

  const toggleSel = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Projects</h1>
        <div className="page-actions">
          <Button variant="dark" icon={Pencil} onClick={() => nav('createProject')}>Create Project</Button>
          <Button variant={mergeMode ? 'grey' : 'dark'} icon={Merge}
            onClick={() => { setMergeMode((v) => !v); setSel([]) }}>
            {mergeMode ? 'Cancel Merge' : 'Merge Projects'}
          </Button>
        </div>
      </div>

      <div className="filters-row">
        <label className="search">
          <Search />
          <input placeholder="Project name…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <span style={{ flex: 1 }} />
        <FilterSelect label="Sort by" value={sort} options={['Last Opened', 'Name', 'Created']} onChange={setSort} />
      </div>

      <div className="table">
        <div className="table-head" style={{ gridTemplateColumns: mergeMode ? `28px ${GRID}` : GRID }}>
          {mergeMode && <span />}
          <span>Name</span><span>Last modified</span><span>Created</span><span>Content</span><span>Audio</span><span />
        </div>
        {list.map((p) => (
          <div key={p.id} className="table-row"
            style={{ gridTemplateColumns: mergeMode ? `28px ${GRID}` : GRID }}
            onClick={() => (mergeMode ? toggleSel(p.id) : nav('project', { id: p.id }))}>
            {mergeMode && <Checkbox on={sel.includes(p.id)} />}
            <span className="cell-name">{p.name}</span>
            <span className="cell-dim">{p.lastModified}</span>
            <span className="cell-dim">{p.created}</span>
            <span className="cell-dim">{p.contents.length}</span>
            <span className="cell-dim">{p.audioIds.length}</span>
            <span onClick={(e) => e.stopPropagation()}>
              <Popover trigger={(toggle) => <IconBtn icon={Ellipsis} label="More" onClick={toggle} />}>
                {(close) => (
                  <>
                    <MenuItem icon={FolderOpen} onClick={() => { nav('project', { id: p.id }); close() }}>Open</MenuItem>
                    <MenuItem icon={Pencil} onClick={() => { setRename(p); close() }}>Rename</MenuItem>
                    <div className="menu-sep" />
                    <MenuItem icon={Trash2} danger onClick={() => { setConfirm(p); close() }}>Delete</MenuItem>
                  </>
                )}
              </Popover>
            </span>
          </div>
        ))}
        {list.length === 0 && (
          <div className="empty-state">
            <h3>No projects found</h3>
            Create your first project from the homepage
          </div>
        )}
      </div>

      {mergeMode && sel.length > 0 && (
        <div className="merge-bar">
          <span className="info">{sel.length} project{sel.length > 1 ? 's' : ''} selected</span>
          <Button variant="mint" disabled={sel.length < 2}
            onClick={() => {
              const name = state.projects.find((p) => p.id === sel[0])?.name + ' (merged)'
              mergeProjects(sel, name)
              setMergeMode(false); setSel([])
            }}>
            Merge {sel.length >= 2 ? `${sel.length} projects` : ''}
          </Button>
        </div>
      )}

      <ConfirmModal open={!!confirm} onClose={() => setConfirm(null)}
        title="Delete project?"
        text={`“${confirm?.name}” with ${confirm?.contents.length} content items will be permanently deleted.`}
        onConfirm={() => deleteProject(confirm.id)} />
      <RenameModal open={!!rename} onClose={() => setRename(null)}
        title="Rename project" initial={rename?.name} onSave={(v) => renameProject(rename.id, v)} />
    </div>
  )
}

/* ---------------- Create project (upload or select audio) ---------------- */
const TABS = ['Upload', 'Plugin', 'Speak', 'Link']

export function CreateProject() {
  const { state, nav, createProject, addAudio } = useApp()
  const [tab, setTab] = useState('Upload')
  const sim = useUploadSim()
  const [sel, setSel] = useState([])
  const [flow, setFlow] = useState(false)

  const canNext = sim.ready || sel.length > 0

  const nowStr = () => {
    const d = new Date(); const p = (n) => String(n).padStart(2, '0')
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`
  }

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
        <button className="back-link" onClick={() => nav('projects')}><ArrowLeft />Projects</button>
        <h1 className="page-title" style={{ flex: 1, textAlign: 'center', marginRight: 90 }}>
          Upload audio or select from existing
        </h1>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
        <Segmented options={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === 'Upload' ? (
        <UploadZone sim={sim} compact />
      ) : (
        <div className="dropzone" style={{ padding: '32px 24px' }}>
          <h3>{tab} source</h3>
          <div className="formats">Use the homepage to add audio via {tab} — or select existing audio below</div>
        </div>
      )}

      <div className="section-label">Select from uploaded audio</div>
      <div className="recent-list">
        {state.audios.map((a) => (
          <AudioRow key={a.id} audio={a} checkbox checked={sel.includes(a.id)}
            onCheck={(id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} />
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
        <Button variant="dark" size="lg" disabled={!canNext} onClick={() => setFlow(true)}>
          Next Step{sel.length > 0 && ` (${sel.length + sim.items.filter((i) => i.status === 'done').length} audio)`}
        </Button>
      </div>

      <CreateContentFlow open={flow} onClose={() => setFlow(false)}
        onDone={(types, params) => {
          const newIds = []
          sim.items.filter((i) => i.status === 'done').forEach((f) => {
            const title = f.name.replace(/\.\w+$/, '')
            addAudio({ title, date: nowStr(), duration: '1:02:30', source: 'upload' })
          })
          const first = state.audios.find((a) => sel.includes(a.id))
          const name = first?.name || first?.title || 'New project'
          const id = createProject({ name, audioIds: sel, types, params })
          nav('project', { id })
          toast('Project created', 'Generation started')
        }} />
    </div>
  )
}
