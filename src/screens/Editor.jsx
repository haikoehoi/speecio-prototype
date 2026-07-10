import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Bold, Italic, Underline, Strikethrough, List, ListOrdered, Code,
  Undo, Clock, Share2, Upload, UserPlus, Trash2, ChevronDown, LoaderCircle, Link2, Ellipsis,
} from 'lucide-react'
import { useApp } from '../App.jsx'
import { Button, IconBtn, Popover, MenuItem, SelectRow, Switch, toast } from '../ui.jsx'
import { ConfirmModal } from '../modals.jsx'
import { PARAM_DEFS } from '../data.js'

export default function Editor({ projectId, contentId }) {
  const { state, nav, updateContent, deleteContent } = useApp()
  const project = state.projects.find((p) => p.id === projectId)
  const content = project?.contents.find((c) => c.id === contentId)

  const [paramsOpen, setParamsOpen] = useState(true)
  const [prompt, setPrompt] = useState('')
  const [regenerating, setRegenerating] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const bodyRef = useRef(null)
  const titleRef = useRef(null)

  useEffect(() => {
    if (bodyRef.current && content) bodyRef.current.innerText = content.body
    if (titleRef.current && content) titleRef.current.innerText = content.title
  }, [contentId]) // eslint-disable-line

  if (!project || !content) return <div className="page"><div className="empty-state">Content not found</div></div>

  const setParam = (k, v) => updateContent(projectId, contentId, { params: { ...content.params, [k]: v } })

  const saveBody = () => {
    const body = bodyRef.current?.innerText ?? content.body
    const title = titleRef.current?.innerText.trim() || content.title
    if (body !== content.body || title !== content.title) {
      updateContent(projectId, contentId, { body, title })
    }
  }

  const regenerate = () => {
    saveBody()
    setRegenerating(true)
    setTimeout(() => {
      const stamp = prompt.trim() ? `\n\n— Regenerated with prompt: “${prompt.trim()}” —\n\n` : '\n\n— Regenerated —\n\n'
      const body = content.body.split('\n').slice(0, 14).join('\n') + stamp + content.body.split('\n').slice(14).join('\n')
      updateContent(projectId, contentId, { body })
      if (bodyRef.current) bodyRef.current.innerText = body
      setRegenerating(false)
      toast('Content regenerated', 'A new version was created')
    }, 2200)
  }

  const exec = (cmd, arg) => {
    document.execCommand(cmd, false, arg)
    bodyRef.current?.focus()
  }

  const versions = [
    { v: 'Current version', d: content.lastModified },
    { v: 'Version 2', d: content.created },
    { v: 'Version 1 (original)', d: content.created },
  ]

  return (
    <div className="editor-layout">
      <aside className="editor-side">
        <button className="back-link" onClick={() => { saveBody(); nav('project', { id: projectId }) }}>
          <ArrowLeft />{project.name}
        </button>

        <button className="side-action" style={{ marginTop: 12, fontWeight: 500 }} onClick={() => setParamsOpen((v) => !v)}>
          Content Parameters
          <ChevronDown size={15} style={{ marginLeft: 'auto', transform: paramsOpen ? 'rotate(180deg)' : 'none', transition: 'transform 200ms var(--ease)' }} />
        </button>

        {paramsOpen && (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="prompt-wrap" style={{ marginBottom: 8 }}>
              <input className="input" placeholder="Add prompt…" maxLength={500}
                value={prompt} onChange={(e) => setPrompt(e.target.value)} style={{ paddingRight: 64 }} />
              <span className="char-count">{prompt.length}/500</span>
            </div>
            {PARAM_DEFS.map((p) => (
              <SelectRow key={p.key} label={p.label} value={content.params[p.key] ?? p.def}
                options={p.options} onChange={(v) => setParam(p.key, v)} />
            ))}
            <div className="select-row" style={{ cursor: 'default', marginBottom: 8 }}>
              <span className="lbl">Humor</span>
              <span className="val" />
              <Switch on={content.params.humor ?? true} onChange={(v) => setParam('humor', v)} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4, marginBottom: 12 }}>
              <Button variant="grey" style={{ flex: 1 }}
                onClick={() => { PARAM_DEFS.forEach((p) => setParam(p.key, p.def)); toast('Parameters reset to default') }}>
                Default
              </Button>
              <Button variant="dark" style={{ flex: 1 }} onClick={regenerate} disabled={regenerating}>
                {regenerating ? 'Generating…' : 'Regenerate'}
              </Button>
            </div>
          </div>
        )}

        <Popover align="left" width={240}
          trigger={(toggle) => (
            <button className="side-action" onClick={toggle}><Clock />Version History</button>
          )}>
          {(close) => versions.map((v, i) => (
            <MenuItem key={i} checked={i === 0}
              onClick={() => { close(); toast(i === 0 ? 'Already on this version' : `Restored ${v.v}`) }}>
              <span>
                {v.v}
                <span style={{ display: 'block', fontSize: 11, color: 'var(--label-3)' }}>{v.d}</span>
              </span>
            </MenuItem>
          ))}
        </Popover>

        <Popover align="left" width={210}
          trigger={(toggle) => (
            <button className="side-action" onClick={toggle}><Share2 />Publish</button>
          )}>
          {(close) => (
            <>
              <MenuItem icon={Link2} onClick={() => { close(); toast('Published to LinkedIn', 'Your post is live (well, almost — it’s a prototype)') }}>LinkedIn</MenuItem>
              <MenuItem icon={Code} onClick={() => { close(); toast('Published to Notion', 'Page created in your workspace') }}>Notion</MenuItem>
              <MenuItem icon={Upload} onClick={() => { close(); toast('Exported to Google Docs') }}>Google Doc</MenuItem>
            </>
          )}
        </Popover>

        <button className="side-action" onClick={() => { toast('Export started', 'Downloading as .docx') }}>
          <Upload />Export
        </button>
        <button className="side-action" onClick={() => {
          navigator.clipboard?.writeText(window.location.href).catch(() => {})
          toast('Share link copied', 'Anyone with the link can view')
        }}>
          <UserPlus />Share
        </button>
        <button className="side-action danger" onClick={() => setConfirmDel(true)}>
          <Trash2 />Delete
        </button>
      </aside>

      <div className="editor-main-wrap">
        {regenerating && (
          <div className="regen-overlay">
            <div style={{ textAlign: 'center' }}>
              <LoaderCircle className="spinner" size={28} style={{ marginBottom: 12 }} />
              <div style={{ fontWeight: 500 }}>Regenerating content…</div>
              <div style={{ color: 'var(--label-3)', fontSize: 13, marginTop: 4 }}>Applying your parameters</div>
            </div>
          </div>
        )}
        <div className="editor-main">
          <div className="editor-title-row">
            <div className="editor-title" contentEditable suppressContentEditableWarning
              ref={titleRef} onBlur={saveBody} spellCheck={false} />
            <Popover trigger={(toggle) => <IconBtn icon={Ellipsis} label="More" onClick={toggle} />}>
              {(close) => (
                <>
                  <MenuItem icon={Upload} onClick={() => { close(); toast('Export started') }}>Export</MenuItem>
                  <MenuItem icon={Trash2} danger onClick={() => { close(); setConfirmDel(true) }}>Delete</MenuItem>
                </>
              )}
            </Popover>
          </div>

          <div className="editor-toolbar">
            <button className="tool-btn" onClick={() => exec('bold')} title="Bold"><Bold /></button>
            <button className="tool-btn" onClick={() => exec('italic')} title="Italic"><Italic /></button>
            <button className="tool-btn" onClick={() => exec('underline')} title="Underline"><Underline /></button>
            <button className="tool-btn" onClick={() => exec('strikeThrough')} title="Strikethrough"><Strikethrough /></button>
            <span className="tool-sep" />
            <button className="tool-btn" onClick={() => exec('formatBlock', 'h1')}>H1</button>
            <button className="tool-btn" onClick={() => exec('formatBlock', 'h2')}>H2</button>
            <button className="tool-btn" onClick={() => exec('formatBlock', 'h3')}>H3</button>
            <span className="tool-sep" />
            <button className="tool-btn" onClick={() => exec('insertUnorderedList')} title="Bullet list"><List /></button>
            <button className="tool-btn" onClick={() => exec('insertOrderedList')} title="Numbered list"><ListOrdered /></button>
            <button className="tool-btn" onClick={() => exec('formatBlock', 'pre')} title="Code"><Code /></button>
            <span className="tool-sep" />
            <button className="tool-btn" onClick={() => exec('undo')} title="Undo"><Undo /></button>
          </div>

          <div className="editor-body" contentEditable suppressContentEditableWarning
            ref={bodyRef} onBlur={saveBody} spellCheck={false} />
        </div>
      </div>

      <ConfirmModal open={confirmDel} onClose={() => setConfirmDel(false)}
        title="Delete content?" text={`“${content.title}” will be permanently deleted.`}
        onConfirm={() => { deleteContent(projectId, contentId); nav('project', { id: projectId }) }} />
    </div>
  )
}
