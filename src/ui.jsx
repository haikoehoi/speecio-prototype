import React, { useEffect, useRef, useState, useCallback } from 'react'
import { Check, ChevronDown, Play, Pause, X, CircleAlert, CircleCheck } from 'lucide-react'

/* ---------- Button ---------- */
export function Button({ variant = 'grey', size = 'md', icon: Icon, children, className = '', ...rest }) {
  const cls = `btn btn-${variant} ${size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : ''} ${className}`
  return (
    <button className={cls} {...rest}>
      {Icon && <Icon />}
      {children}
    </button>
  )
}

export function IconBtn({ icon: Icon, dot, label, className = '', ...rest }) {
  return (
    <button className={`icon-btn ${className}`} aria-label={label} title={label} {...rest}>
      <Icon />
      {dot && <span className="dot" />}
    </button>
  )
}

/* ---------- Segmented control (animated thumb) ---------- */
export function Segmented({ options, value, onChange }) {
  const refs = useRef({})
  const [thumb, setThumb] = useState(null)
  const wrapRef = useRef(null)

  const measure = useCallback(() => {
    const el = refs.current[value]
    const wrap = wrapRef.current
    if (el && wrap) {
      const a = el.getBoundingClientRect()
      const b = wrap.getBoundingClientRect()
      setThumb({ left: a.left - b.left, width: a.width })
    }
  }, [value])

  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  return (
    <div className="segmented" ref={wrapRef}>
      {thumb && <span className="thumb" style={{ left: thumb.left, width: thumb.width }} />}
      {options.map((o) => (
        <button
          key={o}
          ref={(el) => (refs.current[o] = el)}
          className={`seg ${o === value ? 'active' : ''}`}
          onClick={() => onChange(o)}
        >
          {o}
        </button>
      ))}
    </div>
  )
}

/* ---------- Tabs (underline) ---------- */
export function Tabs({ options, value, onChange }) {
  return (
    <div className="tabs">
      {options.map((o) => (
        <button key={o} className={`tab ${o === value ? 'active' : ''}`} onClick={() => onChange(o)}>
          {o}
          {o === value && <span className="ink" />}
        </button>
      ))}
    </div>
  )
}

/* ---------- Modal (with exit animation) ---------- */
export function Modal({ open, onClose, width = 560, children }) {
  const [render, setRender] = useState(open)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    if (open) { setRender(true); setClosing(false) }
    else if (render) {
      setClosing(true)
      const t = setTimeout(() => { setRender(false); setClosing(false) }, 170)
      return () => clearTimeout(t)
    }
  }, [open]) // eslint-disable-line

  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])

  if (!render) return null
  return (
    <div className={`overlay ${closing ? 'closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" style={{ maxWidth: width }}>{children}</div>
    </div>
  )
}

/* ---------- Popover / dropdown menu ---------- */
export function Popover({ trigger, children, align = 'right', width, onOpenChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const k = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', h)
    document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [open])

  useEffect(() => { onOpenChange?.(open) }, [open]) // eslint-disable-line

  const close = () => setOpen(false)
  return (
    <div className="pop-anchor" ref={ref}>
      {trigger(() => setOpen((v) => !v), open)}
      {open && (
        <div className={`menu ${align === 'left' ? 'left' : ''}`}
          style={{ top: 'calc(100% + 6px)', [align]: 0, ...(width ? { minWidth: width } : {}) }}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ icon: Icon, children, danger, checked, ...rest }) {
  return (
    <button className={`menu-item ${danger ? 'danger' : ''}`} {...rest}>
      {Icon && <Icon />}
      {children}
      {checked && <Check className="menu-check" />}
    </button>
  )
}

/* ---------- Filter select (Sort by / Source / etc.) ---------- */
export function FilterSelect({ label, value, options, onChange, chevron = true }) {
  return (
    <Popover
      align="left"
      trigger={(toggle, open) => (
        <button className={`filter-select ${open ? 'open' : ''}`} onClick={toggle}>
          {label && <span className="lbl">{label}</span>}
          <span>{value}</span>
          {chevron && <ChevronDown className="chev" />}
        </button>
      )}
    >
      {(close) => options.map((o) => (
        <MenuItem key={o} checked={o === value} onClick={() => { onChange(o); close() }}>{o}</MenuItem>
      ))}
    </Popover>
  )
}

/* ---------- Param select row (label left, value right) ---------- */
export function SelectRow({ label, value, options, onChange }) {
  return (
    <Popover
      align="left"
      width={280}
      trigger={(toggle, open) => (
        <button className={`select-row ${open ? 'open' : ''}`} onClick={toggle} style={{ marginBottom: 8 }}>
          <span className="lbl">{label}</span>
          <span className="val">{value}</span>
          <ChevronDown />
        </button>
      )}
    >
      {(close) => options.map((o) => (
        <MenuItem key={o} checked={o === value} onClick={() => { onChange(o); close() }}>{o}</MenuItem>
      ))}
    </Popover>
  )
}

/* ---------- Checkbox ---------- */
export function Checkbox({ on }) {
  return (
    <span className={`checkbox ${on ? 'on' : ''}`}>
      <Check strokeWidth={3.5} />
    </span>
  )
}

export function Switch({ on, onChange }) {
  return <button type="button" className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on} />
}

/* ---------- Time helpers ---------- */
export const toSec = (s) => s.split(':').reduce((a, v) => a * 60 + +v, 0)
export const fmt = (sec) => {
  sec = Math.max(0, Math.round(sec))
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/* ---------- Simulated audio player ---------- */
const SPEEDS = [1, 1.5, 2]
export function usePlayer(duration) {
  const total = toSec(duration)
  const [pos, setPos] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(0)

  useEffect(() => {
    if (!playing) return
    const iv = setInterval(() => {
      setPos((p) => {
        // fake time flows 20x faster so progress is visible in a prototype
        const next = p + 0.05 * SPEEDS[speed] * 20
        if (next >= total) { setPlaying(false); return 0 }
        return next
      })
    }, 50)
    return () => clearInterval(iv)
  }, [playing, speed, total])

  return {
    pos, total, playing, speed: SPEEDS[speed],
    toggle: () => setPlaying((v) => !v),
    cycleSpeed: () => setSpeed((s) => (s + 1) % SPEEDS.length),
    seek: (frac) => setPos(frac * total),
  }
}

export function Track({ pos, total, onSeek }) {
  const ref = useRef(null)
  return (
    <div className="track" ref={ref}
      onClick={(e) => {
        const r = ref.current.getBoundingClientRect()
        onSeek?.((e.clientX - r.left) / r.width)
      }}>
      <div className="fill" style={{ width: `${(pos / total) * 100}%` }} />
    </div>
  )
}

export function Player({ duration, big }) {
  const p = usePlayer(duration)
  return (
    <>
      <button className={`play-btn ${big ? 'big' : ''}`} onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
        {p.playing ? <Pause fill="currentColor" strokeWidth={0} /> : <Play fill="currentColor" strokeWidth={0} />}
      </button>
      <Track pos={p.pos} total={p.total} onSeek={p.seek} />
      <span className="time">{fmt(p.pos)} / {duration}</span>
      <button className="speed-btn" onClick={p.cycleSpeed}>{p.speed}×</button>
    </>
  )
}

/* ---------- Toasts ---------- */
let pushToastExternal = null
export function toast(title, text, kind = 'ok') {
  pushToastExternal?.({ id: Math.random().toString(36).slice(2), title, text, kind })
}

export function ToastHost() {
  const [items, setItems] = useState([])
  useEffect(() => {
    pushToastExternal = (t) => {
      setItems((arr) => [...arr, t])
      setTimeout(() => setItems((arr) => arr.map((x) => (x.id === t.id ? { ...x, out: true } : x))), 3600)
      setTimeout(() => setItems((arr) => arr.filter((x) => x.id !== t.id)), 3850)
    }
    return () => { pushToastExternal = null }
  }, [])
  return (
    <div className="toasts">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.out ? 'out' : ''}`}>
          <span className={`icon ${t.kind}`}>
            {t.kind === 'err' ? <CircleAlert size={17} /> : <CircleCheck size={17} />}
          </span>
          <div>
            <div className="tt">{t.title}</div>
            {t.text && <div className="td">{t.text}</div>}
          </div>
          <button className="icon-btn" style={{ width: 24, height: 24, marginLeft: 'auto' }}
            onClick={() => setItems((arr) => arr.filter((x) => x.id !== t.id))}>
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ---------- Waveform ---------- */
const HEIGHTS = [38, 62, 30, 78, 52, 90, 44, 68, 34, 82, 58, 40, 72, 50, 86, 36, 64, 46, 76, 54, 32, 70, 48, 88, 42, 60, 80, 38, 66, 52, 74, 34, 58, 84, 46, 62, 30, 72, 56, 90]
export function GenWave({ progress = 0, idle }) {
  const litCount = Math.floor((progress / 100) * HEIGHTS.length)
  return (
    <div className={`gen-wave ${idle ? 'idle' : ''}`}>
      {HEIGHTS.map((h, i) => (
        <i key={i} className={i < litCount ? 'lit' : ''} style={{ height: `${h}%`, animationDelay: `${i * 0.05}s` }} />
      ))}
    </div>
  )
}

export function RecBars() {
  return (
    <div className="rec-bars">
      {Array.from({ length: 24 }).map((_, i) => (
        <i key={i} style={{ height: `${HEIGHTS[i % HEIGHTS.length]}%`, animationDelay: `${(i % 7) * 0.11}s` }} />
      ))}
    </div>
  )
}
