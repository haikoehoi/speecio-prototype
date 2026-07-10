import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell, PanelLeft, Folder, Download, ArrowUpDown, ImagePlus, Users, LogOut,
  User, Briefcase, X, CircleCheck,
} from 'lucide-react'
import { initialState, uid, defaultParams, SAMPLE_BODY } from './data.js'
import { ToastHost, toast, IconBtn, Button } from './ui.jsx'
import Home from './screens/Home.jsx'
import Projects, { CreateProject } from './screens/Projects.jsx'
import UploadedAudio, { AudioPage } from './screens/Audio.jsx'
import ProjectPage from './screens/Project.jsx'
import Editor from './screens/Editor.jsx'
import { Integrations, BrandDNA } from './screens/Settings.jsx'
import { ProfileModal, WorkspaceModal } from './modals.jsx'
import { Popover, MenuItem } from './ui.jsx'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const LS_KEY = 'speecio-proto-v1'

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const s = JSON.parse(raw)
      if (s && s.projects) return { ...initialState(), ...s, generations: [] }
    }
  } catch {}
  return initialState()
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [route, setRoute] = useState({ name: 'home' })
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileModal, setProfileModal] = useState(null) // 'profile' | 'workspace'
  const [collapsed, setCollapsed] = useState(false)

  // persist (without transient generation progress)
  useEffect(() => {
    const { generations, ...rest } = state
    localStorage.setItem(LS_KEY, JSON.stringify(rest))
  }, [state])

  const nav = (name, extra = {}) => {
    setRoute({ name, ...extra })
    document.querySelector('.main')?.scrollTo({ top: 0 })
  }

  /* ------- generation simulation ------- */
  useEffect(() => {
    if (!state.generations.length) return
    const iv = setInterval(() => {
      // increment computed outside the updater so the updater stays pure
      const inc = 1.5 + Math.random() * 4
      setState((s) => {
        if (!s.generations.length) return s
        const gens = [...s.generations]
        const active = gens[0]
        const nextP = Math.min(100, (active.progress || 0) + inc)
        let projects = s.projects
        let notifications = s.notifications
        let unread = s.unread
        if (nextP >= 100) {
          gens.shift()
          projects = s.projects.map((p) => {
            if (p.id !== active.projectId) return p
            return {
              ...p,
              lastModified: nowStr(),
              contents: p.contents.map((c) =>
                c.id === active.contentId ? { ...c, status: 'ready' } : c),
            }
          })
          notifications = [
            { id: active.id + '-done', kind: 'info', title: `${active.title} is ready`, text: 'Generation finished successfully', time: 'Just now' },
            ...s.notifications,
          ]
          unread = true
        } else {
          gens[0] = { ...active, progress: nextP }
        }
        return { ...s, generations: gens, projects, notifications, unread }
      })
    }, 350)
    return () => clearInterval(iv)
  }, [state.generations.length])

  /* toast when a generation finishes (detected by diffing, kept out of the updater) */
  const prevGensRef = useRef([])
  useEffect(() => {
    const prev = prevGensRef.current
    const finished = prev.filter((g) => (g.progress || 0) > 0 && !state.generations.some((x) => x.id === g.id))
    finished.forEach((g) => toast(`${g.title} is ready`, 'Content generated successfully'))
    prevGensRef.current = state.generations
  }, [state.generations])

  /* ------- actions ------- */
  const actions = useMemo(() => ({
    nav,
    update: (fn) => setState((s) => ({ ...s, ...fn(s) })),

    addAudio(a) {
      setState((s) => ({ ...s, audios: [{ id: uid(), alarm: false, ...a }, ...s.audios] }))
    },
    renameAudio(id, title) {
      setState((s) => ({ ...s, audios: s.audios.map((a) => (a.id === id ? { ...a, title } : a)) }))
    },
    deleteAudio(id) {
      setState((s) => ({ ...s, audios: s.audios.filter((a) => a.id !== id) }))
      toast('Audio deleted')
    },

    createProject({ name, audioIds = [], types = [], params }) {
      const id = uid()
      const contents = types.map((t) => ({
        id: uid(), title: `${name} — ${t}`, type: t,
        lastModified: nowStr(), created: nowStr(),
        status: 'generating', params: params || defaultParams(), body: SAMPLE_BODY,
      }))
      const project = { id, name, lastModified: nowStr(), created: nowStr(), contents, audioIds }
      setState((s) => ({
        ...s,
        projects: [project, ...s.projects],
        generations: [
          ...s.generations,
          ...contents.map((c) => ({ id: uid(), projectId: id, contentId: c.id, title: c.title, type: c.type, progress: 0 })),
        ],
      }))
      return id
    },

    addContents(projectId, types, params) {
      setState((s) => {
        const project = s.projects.find((p) => p.id === projectId)
        const contents = types.map((t) => ({
          id: uid(), title: `${project.name} — ${t}`, type: t,
          lastModified: nowStr(), created: nowStr(),
          status: 'generating', params: params || defaultParams(), body: SAMPLE_BODY,
        }))
        return {
          ...s,
          projects: s.projects.map((p) => (p.id === projectId ? { ...p, contents: [...contents, ...p.contents] } : p)),
          generations: [
            ...s.generations,
            ...contents.map((c) => ({ id: uid(), projectId, contentId: c.id, title: c.title, type: c.type, progress: 0 })),
          ],
        }
      })
    },

    addAudioToProject(projectId, audioIds) {
      setState((s) => ({
        ...s,
        projects: s.projects.map((p) =>
          p.id === projectId ? { ...p, audioIds: [...new Set([...p.audioIds, ...audioIds])], lastModified: nowStr() } : p),
      }))
      toast('Audio added to project')
    },

    renameProject(id, name) {
      setState((s) => ({ ...s, projects: s.projects.map((p) => (p.id === id ? { ...p, name } : p)) }))
    },
    deleteProject(id) {
      setState((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) }))
      toast('Project deleted')
    },
    mergeProjects(ids, name) {
      setState((s) => {
        const sel = s.projects.filter((p) => ids.includes(p.id))
        const merged = {
          id: uid(), name, lastModified: nowStr(), created: nowStr(),
          contents: sel.flatMap((p) => p.contents),
          audioIds: [...new Set(sel.flatMap((p) => p.audioIds))],
        }
        return { ...s, projects: [merged, ...s.projects.filter((p) => !ids.includes(p.id))] }
      })
      toast('Projects merged', `${ids.length} projects were merged into “${name}”`)
    },

    updateContent(projectId, contentId, patch) {
      setState((s) => ({
        ...s,
        projects: s.projects.map((p) =>
          p.id !== projectId ? p : {
            ...p,
            contents: p.contents.map((c) => (c.id === contentId ? { ...c, ...patch, lastModified: nowStr() } : c)),
          }),
      }))
    },
    deleteContent(projectId, contentId) {
      setState((s) => ({
        ...s,
        projects: s.projects.map((p) =>
          p.id !== projectId ? p : { ...p, contents: p.contents.filter((c) => c.id !== contentId) }),
      }))
      toast('Content deleted')
    },

    connect(key) {
      setState((s) => ({ ...s, integrations: { ...s.integrations, [key]: !s.integrations[key] } }))
    },
    installPlugin() {
      setState((s) => ({ ...s, pluginInstalled: true }))
      toast('Chrome plugin installed', 'Your meetings will now sync automatically')
    },
    setBrand(patch) {
      setState((s) => ({ ...s, brand: { ...s.brand, ...patch } }))
    },
    setProfile(patch) {
      setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
    },
    clearNotifications() {
      setState((s) => ({ ...s, notifications: [], unread: false }))
    },
    dismissNotification(id) {
      setState((s) => ({ ...s, notifications: s.notifications.filter((n) => n.id !== id) }))
    },
    markRead() {
      setState((s) => (s.unread ? { ...s, unread: false } : s))
    },
  }), [])

  const ctx = { state, ...actions, route }

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        <Sidebar
          collapsed={collapsed}
          onCollapse={() => setCollapsed((v) => !v)}
          onBell={() => { setNotifOpen((v) => !v); actions.markRead() }}
          onProfile={(which) => setProfileModal(which)}
        />
        <div className="main">
          {route.name === 'home' && <Home />}
          {route.name === 'projects' && <Projects />}
          {route.name === 'createProject' && <CreateProject />}
          {route.name === 'audio' && <UploadedAudio />}
          {route.name === 'audioPage' && <AudioPage id={route.id} />}
          {route.name === 'project' && <ProjectPage id={route.id} tab={route.tab} />}
          {route.name === 'editor' && <Editor projectId={route.projectId} contentId={route.contentId} />}
          {route.name === 'integrations' && <Integrations />}
          {route.name === 'brand' && <BrandDNA />}
        </div>
        {notifOpen && <NotifPanel onClose={() => setNotifOpen(false)} sidebarCollapsed={collapsed} />}
        <ProfileModal open={profileModal === 'profile'} onClose={() => setProfileModal(null)} />
        <WorkspaceModal open={profileModal === 'workspace'} onClose={() => setProfileModal(null)} />
        <ToastHost />
      </div>
    </Ctx.Provider>
  )
}

function nowStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`
}

/* ================= Sidebar ================= */

function Sidebar({ collapsed, onCollapse, onBell, onProfile }) {
  const { state, nav, route } = useApp()
  const initials = state.profile.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

  const item = (id, label, Icon, cls = '') => (
    <button
      className={`nav-item ${cls} ${route.name === id ? 'active' : ''}`}
      onClick={() => nav(id)}
    >
      <Icon size={18} strokeWidth={1.8} />
      <span className="nav-label">{label}</span>
      {collapsed && <span className="tooltip">{label}</span>}
    </button>
  )

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-top">
        <button className="logo" onClick={() => nav('home')} style={{ cursor: 'pointer' }}>
          <span className="logo-mark">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M4 10v4M8 7v10M12 9v6M16 5v14M20 10v4" stroke="#181429" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
          {!collapsed && <span className="logo-text">Speec.io</span>}
        </button>
        {!collapsed && (
          <div className="sidebar-top-icons">
            <IconBtn icon={Bell} dot={state.unread} label="Notifications" onClick={onBell} />
            <IconBtn icon={PanelLeft} label="Collapse sidebar" onClick={onCollapse} />
          </div>
        )}
      </div>
      {collapsed && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 10 }}>
          <IconBtn icon={PanelLeft} label="Expand sidebar" onClick={onCollapse} />
          <IconBtn icon={Bell} dot={state.unread} label="Notifications" onClick={onBell} />
        </div>
      )}

      <Popover
        align="left"
        width={200}
        trigger={(toggle) => (
          <button className="profile-chip" onClick={toggle}>
            <span className="avatar">{initials}</span>
            <div>
              <div className="name">{state.profile.name}</div>
              <div className="plan">{state.profile.plan}</div>
            </div>
          </button>
        )}
      >
        {(close) => (
          <>
            <MenuItem icon={User} onClick={() => { onProfile('profile'); close() }}>Profile</MenuItem>
            <MenuItem icon={Briefcase} onClick={() => { onProfile('workspace'); close() }}>Workspace</MenuItem>
            <div className="menu-sep" />
            <MenuItem icon={LogOut} danger onClick={() => { toast('Logged out', 'This is a prototype — you are still here 🙂'); close() }}>Log Out</MenuItem>
          </>
        )}
      </Popover>

      {item('projects', 'Projects', Folder)}
      {item('audio', 'Uploaded Audio', Download)}
      {item('integrations', 'Integrations', ArrowUpDown)}
      {item('brand', 'Add Brand DNA', ImagePlus, 'mint')}
      <PluginNavItem collapsed={collapsed} />
      <div className="spacer" />
    </aside>
  )
}

function PluginNavItem({ collapsed }) {
  const { state, installPlugin } = useApp()
  return (
    <button className="nav-item blue" onClick={() => !state.pluginInstalled && installPlugin()}>
      {state.pluginInstalled ? <CircleCheck size={18} strokeWidth={1.8} /> : <Users size={18} strokeWidth={1.8} />}
      <span className="nav-label">{state.pluginInstalled ? 'Plugin Installed' : 'Install Chrome Plugin'}</span>
      {collapsed && <span className="tooltip">{state.pluginInstalled ? 'Plugin Installed' : 'Install Chrome Plugin'}</span>}
    </button>
  )
}

/* ================= Notifications panel ================= */

function NotifPanel({ onClose, sidebarCollapsed }) {
  const { state, clearNotifications, dismissNotification } = useApp()
  const ref = useRef(null)

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    const k = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('mousedown', h)
    document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [onClose])

  const gens = state.generations
  const others = state.notifications

  return (
    <div className="notif-panel" ref={ref} style={sidebarCollapsed ? { left: 76 } : undefined}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <IconBtn icon={X} label="Close" onClick={onClose} />
          <span style={{ fontWeight: 500, fontSize: 15 }}>Notifications</span>
        </div>
        {(others.length > 0 || gens.length > 0) && (
          <Button variant="white" size="sm" onClick={clearNotifications}>Clear All</Button>
        )}
      </div>

      {gens.length > 0 && (
        <>
          <div className="notif-group-title">Generations</div>
          {gens.map((g, i) => (
            <div className="notif-card" key={g.id}>
              <div className="t">
                {i > 0 && <span className="spinner" style={{ display: 'inline-flex' }}>◌</span>}
                <span style={{ flex: 1 }}>{g.title}</span>
                <span style={{ color: 'var(--label-2)', fontSize: 12 }}>{Math.round(g.progress || 0)}%</span>
              </div>
              <div className="prog-row">
                <div className="progress"><div className="bar" style={{ width: `${g.progress || 0}%` }} /></div>
                <span>{i === 0 ? `${Math.max(1, Math.round((100 - (g.progress || 0)) / 8))} min left` : 'waiting…'}</span>
              </div>
            </div>
          ))}
        </>
      )}

      {others.length > 0 && <div className="notif-group-title">Other notifications</div>}
      {others.map((n) => (
        <div className="notif-card" key={n.id}>
          <div className="t">
            {n.title}
            <button className="icon-btn" style={{ width: 24, height: 24 }} onClick={() => dismissNotification(n.id)}>
              <X size={13} />
            </button>
          </div>
          {n.text && <div className="d">{n.text}</div>}
          <div className="time">{n.time}</div>
        </div>
      ))}

      {gens.length === 0 && others.length === 0 && (
        <div className="empty-state" style={{ padding: '40px 16px' }}>
          <h3>You're all caught up</h3>
          No new notifications
        </div>
      )}
    </div>
  )
}
