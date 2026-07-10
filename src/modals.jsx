import React, { useEffect, useState } from 'react'
import { X, ArrowLeft, Search } from 'lucide-react'
import { Modal, Button, IconBtn, Checkbox, SelectRow, Switch, toast } from './ui.jsx'
import { CONTENT_TYPES, PARAM_DEFS, defaultParams } from './data.js'
import { useApp } from './App.jsx'

/* ---------- Choose content types ---------- */
export function ChooseTypesModal({ open, onClose, onNext }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState([])
  const [suggest, setSuggest] = useState(false)
  const [suggestText, setSuggestText] = useState('')

  useEffect(() => { if (open) { setSel([]); setQ(''); setSuggest(false); setSuggestText('') } }, [open])

  const list = CONTENT_TYPES.filter((t) => t.toLowerCase().includes(q.toLowerCase()))
  const toggle = (t) => setSel((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))

  return (
    <Modal open={open} onClose={onClose} width={520}>
      <div className="modal-head">
        <IconBtn icon={X} label="Close" onClick={onClose} />
        <span className="modal-title">Choose content types</span>
      </div>
      <div className="modal-body">
        {!suggest ? (
          <>
            <label className="search" style={{ marginBottom: 10 }}>
              <Search />
              <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            {list.map((t) => (
              <div key={t} className="check-row" onClick={() => toggle(t)}>
                <span className="label">{t}</span>
                <Checkbox on={sel.includes(t)} />
              </div>
            ))}
            {list.length === 0 && <div className="empty-state" style={{ padding: '32px 0' }}>Nothing found for “{q}”</div>}
          </>
        ) : (
          <div className="fade-in">
            <p style={{ color: 'var(--label-2)', lineHeight: 1.5, marginBottom: 12 }}>
              Tell us what content type you're missing and we'll look into adding it.
            </p>
            <textarea className="textarea" placeholder="Describe the content type you need…"
              value={suggestText} onChange={(e) => setSuggestText(e.target.value)} autoFocus />
          </div>
        )}
      </div>
      <div className="modal-foot">
        {!suggest ? (
          <>
            <button className="back-link" onClick={() => setSuggest(true)}>Can't Find What You Need?</button>
            <Button variant="dark" disabled={!sel.length} onClick={() => onNext(sel)}>
              Next Step{sel.length > 0 && ` (${sel.length})`}
            </Button>
          </>
        ) : (
          <>
            <button className="back-link" onClick={() => setSuggest(false)}><ArrowLeft />Back</button>
            <Button variant="dark" disabled={!suggestText.trim()}
              onClick={() => { setSuggest(false); toast('Thanks for the suggestion!', 'We’ll review it shortly') }}>
              Submit
            </Button>
          </>
        )}
      </div>
    </Modal>
  )
}

/* ---------- Content parameters ---------- */
export function ParamsModal({ open, onClose, onBack, types = [], onCreate }) {
  const [active, setActive] = useState(0)
  const [params, setParams] = useState({})
  const [prompt, setPrompt] = useState('')

  useEffect(() => {
    if (open) {
      setActive(0)
      setParams(Object.fromEntries(types.map((t) => [t, defaultParams()])))
      setPrompt('')
    }
  }, [open]) // eslint-disable-line

  const type = types[active]
  const cur = params[type] || defaultParams()
  const set = (k, v) => setParams((p) => ({ ...p, [type]: { ...p[type], [k]: v } }))

  return (
    <Modal open={open} onClose={onClose} width={860}>
      <div className="modal-head">
        <IconBtn icon={ArrowLeft} label="Back" onClick={onBack} />
        <span className="modal-title">Content parameters</span>
      </div>
      <div className="modal-body" style={{ display: 'flex', gap: 24 }}>
        <div style={{ width: 200, flexShrink: 0 }}>
          {types.map((t, i) => (
            <button key={t}
              className="nav-item"
              style={{ background: i === active ? 'var(--fill-3)' : undefined, fontWeight: i === active ? 500 : 400 }}
              onClick={() => setActive(i)}>
              <span className="nav-label" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{t}</span>
            </button>
          ))}
        </div>
        <div style={{ flex: 1, minWidth: 0 }} key={type} className="fade-in">
          <div className="prompt-wrap" style={{ marginBottom: 8 }}>
            <input className="input" placeholder="Add prompt…" maxLength={500}
              value={prompt} onChange={(e) => setPrompt(e.target.value)} style={{ paddingRight: 70 }} />
            <span className="char-count">{prompt.length}/500</span>
          </div>
          {PARAM_DEFS.map((p) => (
            <SelectRow key={p.key} label={p.label} value={cur[p.key]} options={p.options}
              onChange={(v) => set(p.key, v)} />
          ))}
          <div className="select-row" style={{ cursor: 'default' }}>
            <span className="lbl">Humor</span>
            <span className="val" />
            <Switch on={cur.humor ?? false} onChange={(v) => set('humor', v)} />
          </div>
        </div>
      </div>
      <div className="modal-foot" style={{ justifyContent: 'flex-end' }}>
        <Button variant="dark"
          onClick={() => (active < types.length - 1 ? setActive(active + 1) : onCreate(params))}>
          {active < types.length - 1 ? 'Next Step' : 'Create Content'}
        </Button>
      </div>
    </Modal>
  )
}

/* ---------- Full create-content flow (types → params) ---------- */
export function CreateContentFlow({ open, onClose, onDone }) {
  const [step, setStep] = useState('types')
  const [types, setTypes] = useState([])

  useEffect(() => { if (open) { setStep('types'); setTypes([]) } }, [open])

  return (
    <>
      <ChooseTypesModal
        open={open && step === 'types'}
        onClose={onClose}
        onNext={(sel) => { setTypes(sel); setStep('params') }}
      />
      <ParamsModal
        open={open && step === 'params'}
        types={types}
        onClose={onClose}
        onBack={() => setStep('types')}
        onCreate={(params) => { onDone(types, params); onClose() }}
      />
    </>
  )
}

/* ---------- Profile ---------- */
export function ProfileModal({ open, onClose }) {
  const { state, setProfile } = useApp()
  const [form, setForm] = useState(state.profile)
  useEffect(() => { if (open) setForm(state.profile) }, [open]) // eslint-disable-line
  const initials = state.profile.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <Modal open={open} onClose={onClose} width={620}>
      <div className="modal-head">
        <IconBtn icon={ArrowLeft} label="Close" onClick={onClose} />
        <span className="modal-title">Profile Settings</span>
      </div>
      <div className="modal-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '8px 0 20px' }}>
          <span className="avatar" style={{ width: 44, height: 44, borderRadius: 12, fontSize: 13 }}>{initials}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 500 }}>Profile photo</div>
            <div style={{ color: 'var(--label-3)', fontSize: 13, marginTop: 2 }}>Help people recognise you</div>
          </div>
          <Button variant="dark" size="sm" onClick={() => toast('Photo upload', 'Not available in the prototype')}>Change</Button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input className="input" placeholder="Full name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" placeholder="Role" value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })} />
          <input className="input" placeholder="Country" value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })} />
          <div className="select-row" style={{ cursor: 'default' }}>
            <span className="lbl">E-mail</span>
            <span className="val">{form.email}</span>
            <Button variant="dark" size="sm" onClick={() => toast('Verification sent', 'Check your inbox to change e-mail')}>Change</Button>
          </div>
          <div className="select-row" style={{ cursor: 'default' }}>
            <span className="lbl">Password</span>
            <span className="val">••••••••••••••••</span>
            <Button variant="dark" size="sm" onClick={() => toast('Reset link sent', 'Check your inbox to reset password')}>Change</Button>
          </div>
        </div>
      </div>
      <div className="modal-foot" style={{ justifyContent: 'flex-end' }}>
        <Button variant="grey" onClick={onClose}>Cancel</Button>
        <Button variant="dark" disabled={!form.name.trim()}
          onClick={() => { setProfile(form); onClose(); toast('Profile saved') }}>Save</Button>
      </div>
    </Modal>
  )
}

export function WorkspaceModal({ open, onClose }) {
  const { state } = useApp()
  return (
    <Modal open={open} onClose={onClose} width={560}>
      <div className="modal-head">
        <IconBtn icon={ArrowLeft} label="Close" onClick={onClose} />
        <span className="modal-title">Workspace</span>
      </div>
      <div className="modal-body">
        <div className="select-row" style={{ cursor: 'default', marginBottom: 8 }}>
          <span className="lbl">Plan</span>
          <span className="val">{state.profile.plan}</span>
          <Button variant="mint" size="sm" onClick={() => toast('Upgrade', 'Billing is disabled in the prototype')}>Upgrade to Pro</Button>
        </div>
        <div className="select-row" style={{ cursor: 'default', marginBottom: 8 }}>
          <span className="lbl">Members</span>
          <span className="val">1 member</span>
          <Button variant="dark" size="sm" onClick={() => toast('Invite sent', 'Not really — it’s a prototype')}>Invite</Button>
        </div>
        <div className="select-row" style={{ cursor: 'default' }}>
          <span className="lbl">Minutes used</span>
          <span className="val" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="progress" style={{ maxWidth: 160 }}><span className="bar dark" style={{ width: '64%', display: 'block' }} /></span>
            192 / 300 min
          </span>
        </div>
      </div>
    </Modal>
  )
}

/* ---------- Generic confirm ---------- */
export function ConfirmModal({ open, onClose, title, text, confirmLabel = 'Delete', onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} width={420}>
      <div className="modal-head">
        <span className="modal-title">{title}</span>
      </div>
      <div className="modal-body">
        <p style={{ color: 'var(--label-2)', lineHeight: 1.5 }}>{text}</p>
      </div>
      <div className="modal-foot" style={{ justifyContent: 'flex-end', borderTop: 'none', paddingTop: 0 }}>
        <Button variant="grey" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

/* ---------- Rename ---------- */
export function RenameModal({ open, onClose, title, initial, onSave }) {
  const [v, setV] = useState(initial || '')
  useEffect(() => { if (open) setV(initial || '') }, [open, initial])
  return (
    <Modal open={open} onClose={onClose} width={420}>
      <div className="modal-head"><span className="modal-title">{title}</span></div>
      <div className="modal-body">
        <input className="input" value={v} autoFocus onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && v.trim() && (onSave(v.trim()), onClose())} />
      </div>
      <div className="modal-foot" style={{ justifyContent: 'flex-end', borderTop: 'none', paddingTop: 0 }}>
        <Button variant="grey" onClick={onClose}>Cancel</Button>
        <Button variant="dark" disabled={!v.trim()} onClick={() => { onSave(v.trim()); onClose() }}>Save</Button>
      </div>
    </Modal>
  )
}
