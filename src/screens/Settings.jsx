import React, { useState } from 'react'
import { Plus, CircleCheck, X } from 'lucide-react'
import { useApp } from '../App.jsx'
import { Button, Tabs, toast } from '../ui.jsx'

/* ---------------- Integrations ---------------- */
const CONNECTORS = [
  { key: 'notion', name: 'Notion', group: 'Workspace connectors', icon: 'N', bg: '#f5f5f4' },
  { key: 'linkedin', name: 'Linkedin', group: 'Project connectors', icon: 'in', bg: '#e8f1fb', color: '#0a66c2' },
  { key: 'googledoc', name: 'Google Doc', group: 'Project connectors', icon: 'D', bg: '#e8f0fe', color: '#3478f6' },
]

export function Integrations() {
  const { state, connect } = useApp()
  const groups = [...new Set(CONNECTORS.map((c) => c.group))]
  return (
    <div className="page" style={{ maxWidth: 960 }}>
      <div className="page-head"><h1 className="page-title">Integrations</h1></div>
      {groups.map((g) => (
        <div key={g}>
          <div className="section-label">{g}</div>
          {CONNECTORS.filter((c) => c.group === g).map((c) => {
            const on = state.integrations[c.key]
            return (
              <div className="connector" key={c.key}>
                <span className="app-icon" style={{ background: c.bg, color: c.color || 'var(--label-1)' }}>{c.icon}</span>
                <span className="cname">{c.name}</span>
                {on ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="connected-badge"><CircleCheck size={16} />Connected</span>
                    <Button variant="ghost" size="sm" onClick={() => { connect(c.key); toast(`${c.name} disconnected`) }}>Disconnect</Button>
                  </div>
                ) : (
                  <Button variant="dark" icon={Plus} onClick={() => { connect(c.key); toast(`${c.name} connected`, 'You can now publish directly') }}>
                    Connect
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/* ---------------- Brand DNA ---------------- */
const BRAND_TABS = ['Brand Voice', 'Visual Identity', 'Messaging', 'Audience', 'Content Examples']

const UPLOAD_ROWS = {
  'Brand Voice': [
    ['guidelines', 'Content Guedlines', 'Docx, Exel, PDF, PPT'],
    ['terminology', 'Terminology', 'Docx, Exel, PDF, PPT'],
  ],
  'Visual Identity': [
    ['logo', 'Logo pack', 'SVG, PNG, PDF'],
    ['palette', 'Color palette & fonts', 'Docx, PDF, Figma link'],
  ],
  Messaging: [
    ['positioning', 'Positioning doc', 'Docx, PDF'],
    ['pitch', 'Pitch deck', 'PPT, PDF'],
  ],
  Audience: [
    ['personas', 'Personas & ICP', 'Docx, Exel, PDF'],
  ],
  'Content Examples': [
    ['examples', 'Best performing posts', 'Docx, PDF, links'],
  ],
}

export function BrandDNA() {
  const { state, setBrand } = useApp()
  const [tab, setTab] = useState('Brand Voice')
  const b = state.brand

  const uploadFile = (key, label) => {
    setBrand({ files: { ...b.files, [key]: `${label}.pdf` } })
    toast('File uploaded', `${label}.pdf added to Brand DNA`)
  }
  const removeFile = (key) => {
    const files = { ...b.files }
    delete files[key]
    setBrand({ files })
  }

  return (
    <div className="page" style={{ maxWidth: 1104 }}>
      <div className="page-head"><h1 className="page-title">Brand DNA</h1></div>
      <Tabs options={BRAND_TABS} value={tab} onChange={setTab} />

      <div key={tab} className="fade-in">
        {tab === 'Brand Voice' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              <input className="input" placeholder="Brand name…" value={b.name}
                onChange={(e) => setBrand({ name: e.target.value })} />
              <input className="input" placeholder="Website…" value={b.website}
                onChange={(e) => setBrand({ website: e.target.value })} />
            </div>
            <div className="prompt-wrap">
              <textarea className="textarea" placeholder="Brand terms…" maxLength={1200} rows={3}
                value={b.terms} onChange={(e) => setBrand({ terms: e.target.value })} />
              <span className="char-count" style={{ position: 'absolute', right: 14, top: 14 }}>{b.terms.length}/1200</span>
            </div>
          </>
        )}
        {tab === 'Messaging' && (
          <textarea className="textarea" rows={4} placeholder="Key messages, value props, taglines…"
            value={b.messaging || ''} onChange={(e) => setBrand({ messaging: e.target.value })} />
        )}
        {tab === 'Audience' && (
          <textarea className="textarea" rows={4} placeholder="Who are you writing for? Roles, industries, pains…"
            value={b.audience || ''} onChange={(e) => setBrand({ audience: e.target.value })} />
        )}

        {(UPLOAD_ROWS[tab] || []).map(([key, label, formats]) => (
          <div className="upload-row" key={key}>
            <div className="ut">
              <div className="t">{label}</div>
              <div className="d">{formats}</div>
            </div>
            {b.files[key] ? (
              <span className="file-chip">
                {b.files[key]}
                <button onClick={() => removeFile(key)} aria-label="Remove file"><X size={12} /></button>
              </span>
            ) : (
              <Button variant="dark" icon={Plus} onClick={() => uploadFile(key, label)}>Upload File</Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
