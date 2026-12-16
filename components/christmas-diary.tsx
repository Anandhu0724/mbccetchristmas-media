'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, AudioLines, CalendarClock, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, Menu, Music2, PencilLine, Search, Send, Snowflake, Sparkles, X } from 'lucide-react'
import { departments, getDeviceToken, reactions, type Department, type DiaryEntry, type Reaction, type Role } from '@/lib/christmas-diary'
import { ChristmasCountdown } from '@/components/christmas-countdown'
import { JoinQr } from '@/components/join-qr'

const campus = '/mbc-campus.jpg'
const crest = '/mbc-college-crest.png'
const roles: Role[] = ['Student', 'Alumni', 'Faculty']
const roleEmoji: Record<Role, string> = { Student: '🎓', Alumni: '🎖️', Faculty: '🍎' }
const initialReactions = { '🎄': 0, '❤️': 0, '🎅': 0, '✨': 0 }

function useSnow() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    let width = 0
    let height = 0
    let animation = 0
    const flakes = Array.from({ length: 54 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.6, v: Math.random() * 0.0007 + 0.00025, drift: Math.random() * 0.0003 }))
    const resize = () => { width = canvas.width = window.innerWidth * devicePixelRatio; height = canvas.height = window.innerHeight * devicePixelRatio; canvas.style.width = `${window.innerWidth}px`; canvas.style.height = `${window.innerHeight}px`; ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0) }
    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      flakes.forEach((flake) => { flake.y += flake.v; flake.x += Math.sin(flake.y * 9) * flake.drift; if (flake.y > 1) { flake.y = -0.02; flake.x = Math.random() } ctx.beginPath(); ctx.arc(flake.x * window.innerWidth, flake.y * window.innerHeight, flake.r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,247,223,.65)'; ctx.fill() })
      animation = requestAnimationFrame(draw)
    }
    resize(); draw(); window.addEventListener('resize', resize)
    return () => { cancelAnimationFrame(animation); window.removeEventListener('resize', resize) }
  }, [])
  return canvasRef
}

function compressImage(file: File, maxSize = 1500): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/webp', 0.78))
      URL.revokeObjectURL(image.src)
    }
    image.onerror = reject
    image.src = URL.createObjectURL(file)
  })
}

function WishModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (entry: DiaryEntry) => Promise<void> }) {
  const [role, setRole] = useState<Role>('Student')
  const [photo, setPhoto] = useState('')
  const [name, setName] = useState('')
  const [wish, setWish] = useState('')
  const [department, setDepartment] = useState<Department>('CSE')
  const [year, setYear] = useState('1st Year')
  const [batch, setBatch] = useState('')
  const [position, setPosition] = useState('')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [consent, setConsent] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const handleFile = async (file?: File) => { if (file && file.type.startsWith('image/')) { try { setPhoto(await compressImage(file, 1200)) } catch { setError('This image could not be loaded. Please try another one.') } } }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !wish.trim()) { setError('Please add your name and Christmas wish.'); return }
    if (!consent) { setError('Please allow your photo and wish to appear on the MBC Christmas Wall.'); return }
    const detail = role === 'Student' ? { year } : role === 'Alumni' ? { batch: batch.trim() || undefined } : { position: position.trim() || undefined }
    setSaving(true); setError('')
    try { await onSubmit({ id: crypto.randomUUID(), name: name.trim(), role, department, ...detail, wish: wish.trim(), photo: photo || campus, createdAt: new Date().toISOString(), reactions: { ...initialReactions } }) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Your wish could not be saved. Please try again.') }
    finally { setSaving(false) }
  }
  return <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="dialog wish-dialog" role="dialog" aria-modal="true" aria-labelledby="wish-title"><button className="close-button" onClick={onClose} aria-label="Close"><X /></button><p className="eyebrow">A little joy goes a long way</p><h2 id="wish-title">Add Your Christmas Note</h2><p className="dialog-subtitle">Leave a little warmth on the MBC Christmas wall.</p><form onSubmit={submit}><label className="field-label" htmlFor="wish-name">Your name <span>Required</span></label><input id="wish-name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya Mathew" required maxLength={80} autoFocus /><fieldset className="role-set"><legend className="field-label">I&apos;m sharing as</legend><div className="role-options">{roles.map((item) => <button type="button" key={item} className={`role-option ${role === item ? 'selected' : ''}`} onClick={() => setRole(item)} aria-pressed={role === item}>{roleEmoji[item]} {item}</button>)}</div></fieldset><div className="field-grid"><label className="field-label" htmlFor="wish-dept">Department<select id="wish-dept" className="form-input" value={department} onChange={(e) => setDepartment(e.target.value as Department)}>{departments.map((dept) => <option key={dept}>{dept}</option>)}</select></label>{role === 'Student' ? <label className="field-label" htmlFor="wish-year">Year of study<select id="wish-year" className="form-input" value={year} onChange={(e) => setYear(e.target.value)}>{['1st Year', '2nd Year', '3rd Year', '4th Year'].map((item) => <option key={item}>{item}</option>)}</select></label> : role === 'Alumni' ? <label className="field-label" htmlFor="wish-batch">Graduation batch <span>Optional</span><input id="wish-batch" className="form-input" value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="Class of 2024" maxLength={50} /></label> : <label className="field-label" htmlFor="wish-position">Position / designation<input id="wish-position" className="form-input" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Associate Professor" maxLength={70} /></label>}</div><label className="field-label" htmlFor="wish-text">Your Christmas wish <span>Required</span></label><textarea id="wish-text" className="form-input wish-textarea" value={wish} onChange={(e) => setWish(e.target.value.slice(0, 600))} placeholder="Share a little joy with your MBC family..." required maxLength={600} /><div className="character-count">{wish.length} / 600</div><span className="field-label upload-label">Celebration photo <span>Optional</span></span><button type="button" className={`upload-drop ${dragging ? 'dragging' : ''}`} onClick={() => fileRef.current?.click()} onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); void handleFile(e.dataTransfer.files[0]) }}>{photo ? <img src={photo} alt="Selected celebration" /> : <><Camera /><span>Drop a photo here, or browse</span><small>JPG, PNG · compressed securely in your browser</small></>}<input ref={fileRef} hidden type="file" accept="image/*" onChange={(e) => void handleFile(e.target.files?.[0])} /></button>{photo && <button type="button" className="remove-photo" onClick={() => setPhoto('')}>Remove photo</button>}<label className="consent-row"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I allow my photo and wish to be displayed on the MBC Christmas Wall.</span></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="primary-button submit-button" type="submit" disabled={saving || !consent}><Send size={17} /> {saving ? 'Saving your wish…' : 'Pin my wish to the wall'}</button></form></section></div>
}

function FrameStudio({ entry, onClose }: { entry?: DiaryEntry; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [photo, setPhoto] = useState(entry?.photo || '')
  const [name, setName] = useState(entry?.name || '')
  const [affiliation, setAffiliation] = useState(entry ? `${roleEmoji[entry.role]} ${entry.role} · ${entry.department}` : '🎓 Student · CSE')
  const [greeting, setGreeting] = useState(entry?.wish || 'May your days be merry and bright!')
  const [design, setDesign] = useState(0)
  const [ratio, setRatio] = useState<'story' | 'square'>('story')
  const [ready, setReady] = useState(false)
  const designs = ['Classic Red & Gold', 'Snowy Polaroid Night', 'Golden Holly Border']
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = ratio === 'story' ? 540 : 600
    const h = ratio === 'story' ? 960 : 600
    canvas.width = w; canvas.height = h
    const context = canvas.getContext('2d')
    if (!context) return
    const palettes = [['#65121b', '#bb2731', '#f6d98d'], ['#102822', '#244a3e', '#fff4dd'], ['#7c4319', '#c3822e', '#fff1c2']]
    const [deep, accent, gold] = palettes[design]
    const gradient = context.createLinearGradient(0, 0, w, h); gradient.addColorStop(0, deep); gradient.addColorStop(1, accent)
    context.fillStyle = gradient; context.fillRect(0, 0, w, h)
    context.strokeStyle = gold; context.lineWidth = 5; context.strokeRect(20, 20, w - 40, h - 40)
    context.strokeStyle = `${gold}99`; context.lineWidth = 1; context.strokeRect(31, 31, w - 62, h - 62)
    context.fillStyle = gold; context.font = `${ratio === 'story' ? 17 : 15}px Arial`; context.textAlign = 'center'; context.fillText('✦  MBC CHRISTMAS DIARY  ✦', w / 2, 66)
    const image = new Image(); image.crossOrigin = 'anonymous'
    image.onload = () => {
      const top = ratio === 'story' ? 128 : 110; const imageHeight = ratio === 'story' ? 525 : 340; const imageWidth = w - 100
      context.save(); context.beginPath(); context.roundRect(50, top, imageWidth, imageHeight, 16); context.clip()
      const scale = Math.max(imageWidth / image.width, imageHeight / image.height); const dw = image.width * scale; const dh = image.height * scale
      context.drawImage(image, (w - dw) / 2, top + (imageHeight - dh) / 2, dw, dh); context.restore()
      context.strokeStyle = gold; context.lineWidth = 3; context.strokeRect(50, top, imageWidth, imageHeight)
      const logo = new Image(); logo.crossOrigin = 'anonymous'; logo.onload = () => { const badge = ratio === 'story' ? 78 : 68; const x = w / 2 - badge / 2; const y = ratio === 'story' ? 696 : 483; context.drawImage(logo, x, y, badge, badge); setReady(true) }; logo.onerror = () => setReady(true); logo.src = crest
      context.fillStyle = '#fff5df'; context.font = `bold ${ratio === 'story' ? 28 : 25}px Georgia`; context.textAlign = 'center'; context.fillText(name || 'A Christmas wish', w / 2, ratio === 'story' ? 790 : 540, w - 70)
      context.fillStyle = gold; context.font = `${ratio === 'story' ? 15 : 13}px Arial`; context.fillText(affiliation, w / 2, ratio === 'story' ? 817 : 560, w - 70)
      context.fillStyle = '#fff5df'; context.font = `${ratio === 'story' ? 18 : 14}px Arial`; const words = greeting.split(' '); let line = ''; let lines: string[] = []; words.forEach((word) => { const test = `${line}${word} `; if (context.measureText(test).width > w - 90) { lines.push(line.trim()); line = `${word} ` } else line = test }); lines.push(line.trim()); lines.slice(0, ratio === 'story' ? 3 : 2).forEach((text, i) => context.fillText(text, w / 2, (ratio === 'story' ? 844 : 581) + i * (ratio === 'story' ? 24 : 19), w - 70))
      context.fillStyle = gold; context.font = `${ratio === 'story' ? 13 : 11}px Arial`; context.fillText('PEERMADE  ·  MY LORD AND MY GOD', w / 2, h - (ratio === 'story' ? 48 : 18))
    }
    image.onerror = () => setReady(true)
    setReady(false); image.src = photo || campus
  }, [photo, name, affiliation, greeting, design, ratio])
  const download = () => { const canvas = canvasRef.current; if (!canvas) return; const link = document.createElement('a'); link.download = `mbc-christmas-${ratio}.png`; link.href = canvas.toDataURL('image/png'); link.click() }
  const share = async () => { const canvas = canvasRef.current; if (!canvas) return; const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png')); if (!blob) return; const file = new File([blob], `mbc-christmas-${ratio}.png`, { type: 'image/png' }); if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'MBC Christmas Diary', text: 'Season’s greetings from Peermade!' }); else download() }
  const loadPhoto = async (file?: File) => { if (file && file.type.startsWith('image/')) setPhoto(await compressImage(file, 1800)) }
  return <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="dialog studio-dialog" role="dialog" aria-modal="true" aria-labelledby="studio-title"><button className="close-button" onClick={onClose} aria-label="Close"><X /></button><p className="eyebrow">A keepsake from the hills</p><h2 id="studio-title">Christmas Frame Studio</h2><p className="dialog-subtitle">Make a little holiday magic to share.</p><div className="studio-layout"><div className="studio-controls"><label className="field-label" htmlFor="frame-name">Name<input id="frame-name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={60} /></label><label className="field-label" htmlFor="frame-affiliation">Role / department<input id="frame-affiliation" className="form-input" value={affiliation} onChange={(e) => setAffiliation(e.target.value.slice(0, 60))} maxLength={60} /></label><label className="field-label" htmlFor="frame-greeting">Greeting<textarea id="frame-greeting" className="form-input" value={greeting} onChange={(e) => setGreeting(e.target.value.slice(0, 100))} maxLength={100} /></label><label className="field-label" htmlFor="frame-upload">Photo<input id="frame-upload" className="form-input file-input" type="file" accept="image/*" onChange={(e) => void loadPhoto(e.target.files?.[0])} /></label><span className="field-label">Frame design</span><div className="design-list">{designs.map((item, index) => <button key={item} className={`design-choice ${design === index ? 'active' : ''}`} onClick={() => setDesign(index)}>{design === index && <Check size={15} />}{item}</button>)}</div><span className="field-label">Image format</span><div className="ratio-control"><button className={ratio === 'story' ? 'active' : ''} onClick={() => setRatio('story')}>9:16 Story</button><button className={ratio === 'square' ? 'active' : ''} onClick={() => setRatio('square')}>1:1 Square</button></div><button className="primary-button" onClick={download}><ArrowDown size={17} /> Download image</button><button className="secondary-button" onClick={() => void share()}><Send size={16} /> Share frame</button></div><div className="frame-preview-wrap"><div className={`frame-preview ${ratio}`}><canvas ref={canvasRef} aria-label="Live preview of your Christmas frame" /></div><p>{ready ? 'Your keepsake is ready' : 'Preparing your keepsake…'}</p></div></div></section></div>
}

function EntryCard({ entry, onReact, onFrame, onPhoto, onReport, onEdit, onDelete, onOpen }: { entry: DiaryEntry; onReact: (id: string, emoji: Reaction) => void; onFrame: (entry: DiaryEntry) => void; onPhoto: (src: string) => void; onReport: (id: string) => void; onEdit: (entry: DiaryEntry) => void; onDelete: (id: string) => void; onOpen: (entry: DiaryEntry) => void }) {
  const [liked, setLiked] = useState<Reaction[]>([])
  const when = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(entry.createdAt))
  const detail = entry.year || entry.batch || entry.position || ''
  return <article className="wish-card"><button className="polaroid" aria-label={`View ${entry.name}'s photo`} onClick={() => onPhoto(entry.photo)}><img src={entry.photo} alt={`${entry.name}'s Christmas memory at MBC`} /><span className="photo-caption">A little MBC Christmas magic</span></button><div className="card-copy"><div className="card-meta"><span className={`role-badge ${entry.role.toLowerCase()}`}>{roleEmoji[entry.role]} {entry.role}</span><time>{when}</time></div><p className="wish-copy">“{entry.wish}”</p><div className="author-line"><div className="avatar-initial">{entry.name.charAt(0).toUpperCase()}</div><div><strong>{entry.name}</strong><span>{[detail, entry.department].filter(Boolean).join(' · ')}</span></div></div><div className="card-actions"><div className="reaction-row">{reactions.map((emoji) => <button key={emoji} className={`reaction ${liked.includes(emoji) ? 'reacted' : ''}`} onClick={() => { if (!liked.includes(emoji)) { onReact(entry.id, emoji); setLiked([...liked, emoji]) } }} aria-label={`React with ${emoji}, ${entry.reactions[emoji] || 0} reactions`} aria-pressed={liked.includes(emoji)}>{emoji}<span>{entry.reactions[emoji] || 0}</span></button>)}</div><button className="frame-link" onClick={() => onFrame(entry)}><Camera size={14} /> Frame & share</button><button className="frame-link" onClick={() => { void navigator.clipboard.writeText(`${window.location.origin}/wish/${entry.id}`) }} aria-label="Copy link to wish">Copy link</button><button className="frame-link" onClick={() => onOpen(entry)}>Open wish</button><details className="report-menu"><summary aria-label="More options for this wish">•••</summary>{entry.owned ? <><button onClick={() => onEdit(entry)}>Edit wish</button><button onClick={() => onDelete(entry.id)}>Delete wish</button></> : <button onClick={() => onReport(entry.id)}>Report wish</button>}</details></div></div></article>
}

export default function ChristmasDiary() {
  const snowRef = useSnow()
  const [entries, setEntries] = useState<DiaryEntry[]>([])
  const [roleFilter, setRoleFilter] = useState('All Wishes')
  const [deptFilter, setDeptFilter] = useState('All Departments')
  const [search, setSearch] = useState('')
  const [wishOpen, setWishOpen] = useState(false)
  const [studioOpen, setStudioOpen] = useState(false)
  const [studioEntry, setStudioEntry] = useState<DiaryEntry | undefined>()
  const [lightbox, setLightbox] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const audioRef = useRef<AudioContext | null>(null)
  const [wallError, setWallError] = useState('')
  const [language, setLanguage] = useState<'en' | 'ml'>('en')
  const [view, setView] = useState<'grid' | 'tree'>('grid')
  const [selectedWish, setSelectedWish] = useState<DiaryEntry | null>(null)
  const [events, setEvents] = useState<{ id: string; title: string; eventDate: string; venue: string }[]>([])
  const [now, setNow] = useState(Date.now())
  const copy = language === 'ml'
    ? { home: 'ഹോം', wall: 'ആശംസകൾ', studio: 'ഫ്രെയിം സ്റ്റുഡിയോ', about: 'കോളേജ്', write: 'ആശംസ എഴുതുക', heading: 'ക്രിസ്മസ് ആശംസകൾ', note: 'ഒരു ആശംസ പങ്കിടൂ', grid: 'ഗ്രിഡ്', tree: 'ക്രിസ്മസ് മരം' }
    : { home: 'Home', wall: 'Diary wall', studio: 'Frame studio', about: 'About', write: 'Write in the Diary', heading: 'A little Christmas stays with you.', note: 'Notes from our MBC family', grid: 'Grid', tree: 'Wish Tree' }
  const refreshEntries = async () => {
    try { const response = await fetch('/api/wishes', { cache: 'no-store' }); if (!response.ok) throw new Error('Could not sync the Christmas Wall.'); setEntries(await response.json()); setWallError('') }
    catch { setWallError('The wall could not connect right now. Please refresh to try again.') }
  }
  useEffect(() => { void refreshEntries(); const timer = window.setInterval(() => void refreshEntries(), 20000); return () => window.clearInterval(timer) }, [])
  useEffect(() => { const load = async () => { try { const response = await fetch('/api/events', { cache: 'no-store' }); if (response.ok) setEvents(await response.json()) } catch {} }; void load(); const timer = window.setInterval(load, 30000); const clock = window.setInterval(() => setNow(Date.now()), 60000); return () => { window.clearInterval(timer); window.clearInterval(clock) } }, [])
  useEffect(() => { const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setWishOpen(false); setStudioOpen(false); setLightbox('') } }; window.addEventListener('keydown', handleKey); return () => window.removeEventListener('keydown', handleKey) }, [])
  const filtered = useMemo(() => entries.filter((entry) => (roleFilter === 'All Wishes' || entry.role === roleFilter) && (deptFilter === 'All Departments' || entry.department === deptFilter) && (!search || `${entry.name} ${entry.wish} ${entry.department}`.toLowerCase().includes(search.toLowerCase()))), [entries, roleFilter, deptFilter, search])
  const stats = useMemo(() => ({ students: entries.filter((entry) => entry.role === 'Student').length, alumni: entries.filter((entry) => entry.role === 'Alumni').length, faculty: entries.filter((entry) => entry.role === 'Faculty').length }), [entries])
  const departmentCounts = useMemo(() => departments.map((department) => ({ department, count: entries.filter((entry) => entry.department === department).length })).sort((a, b) => b.count - a.count), [entries])
  const featuredWish = useMemo(() => entries.find((entry) => entry.featured) || entries.filter((entry) => now - new Date(entry.createdAt).getTime() <= 86_400_000).sort((a, b) => reactions.reduce((sum, reaction) => sum + (b.reactions[reaction] || 0), 0) - reactions.reduce((sum, reaction) => sum + (a.reactions[reaction] || 0), 0))[0], [entries, now])
  const submitEntry = async (entry: DiaryEntry) => {
    const response = await fetch('/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-device-token': getDeviceToken() }, body: JSON.stringify({ action: 'create', ...entry, consent: true }) })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Your wish could not be saved.')
    setEntries((current) => [result, ...current]); setWishOpen(false); document.getElementById('diary-wall')?.scrollIntoView({ behavior: 'smooth' })
  }
  const react = async (id: string, emoji: Reaction) => {
    try {
      const response = await fetch('/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-device-token': getDeviceToken() }, body: JSON.stringify({ action: 'react', id, reaction: emoji }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      if (!result.duplicate) setEntries((current) => current.map((entry) => entry.id === id ? { ...entry, reactions: result.reactions } : entry))
    } catch { setWallError('Your reaction could not sync. Please try again.') }
  }
  const report = async (id: string) => {
    const response = await fetch('/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-device-token': getDeviceToken() }, body: JSON.stringify({ action: 'report', id }) })
    if (response.ok) await refreshEntries()
  }
  const editWish = async (entry: DiaryEntry) => {
    const wish = window.prompt('Edit your Christmas wish', entry.wish)
    if (!wish?.trim() || wish === entry.wish) return
    const response = await fetch('/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-device-token': getDeviceToken() }, body: JSON.stringify({ action: 'edit', id: entry.id, wish }) })
    const result = await response.json()
    if (!response.ok) { setWallError(result.error || 'Could not edit your wish.'); return }
    setEntries((current) => current.map((item) => item.id === entry.id ? result : item))
  }
  const deleteWish = async (id: string) => {
    if (!window.confirm('Delete your Christmas wish? This cannot be undone.')) return
    const response = await fetch('/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-device-token': getDeviceToken() }, body: JSON.stringify({ action: 'delete', id }) })
    if (response.ok) setEntries((current) => current.filter((item) => item.id !== id))
  }
  const openStudio = (entry?: DiaryEntry) => { setStudioEntry(entry); setStudioOpen(true) }
  const toggleMusic = () => {
    if (musicOn) { void audioRef.current?.close(); audioRef.current = null; setMusicOn(false); return }
    const audio = new AudioContext(); audioRef.current = audio; setMusicOn(true)
    const playBell = (frequency: number, delay: number) => { const oscillator = audio.createOscillator(); const gain = audio.createGain(); oscillator.type = 'sine'; oscillator.frequency.value = frequency; gain.gain.setValueAtTime(0, audio.currentTime + delay); gain.gain.linearRampToValueAtTime(0.06, audio.currentTime + delay + 0.03); gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + delay + 1.2); oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(audio.currentTime + delay); oscillator.stop(audio.currentTime + delay + 1.25) }
    ;[523.25, 659.25, 783.99, 1046.5, 783.99, 659.25].forEach((frequency, index) => playBell(frequency, index * 0.48))
    window.setTimeout(() => { if (audioRef.current === audio) { setMusicOn(false); void audio.close(); audioRef.current = null } }, 3800)
  }
  return <main className={language === 'ml' ? 'christmas-app malayalam' : 'christmas-app'}><canvas ref={snowRef} className="page-snow" aria-hidden="true" /><section className="hero-frame" id="home"><div className="hero-glow" /><div className="fairy-lights" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</div><header className="site-nav"><a className="brand" href="#home"><span className="brand-crest"><img src={crest} alt="MBCCET crest" /></span><span>MBC <em>Christmas Diary</em></span></a><button className="mobile-menu" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button><nav className={menuOpen ? 'nav-links open' : 'nav-links'} aria-label="Main navigation"><a href="#home" onClick={() => setMenuOpen(false)}>{copy.home}</a><a href="#diary-wall" onClick={() => setMenuOpen(false)}>{copy.wall}</a><a href="#frame-studio" onClick={(e) => { e.preventDefault(); openStudio(); setMenuOpen(false) }}>{copy.studio}</a><a href="#about" onClick={() => setMenuOpen(false)}>{copy.about}</a></nav><div className="nav-actions"><button className="nav-icon lang-toggle" aria-label="Toggle English and Malayalam" onClick={() => setLanguage(language === 'en' ? 'ml' : 'en')}>{language === 'en' ? 'മ' : 'EN'}</button><button className="nav-icon" aria-label="Write a Christmas wish" onClick={() => setWishOpen(true)}><PencilLine size={15} /></button><button className="nav-icon" aria-label="Create a Christmas frame" onClick={() => openStudio()}><Camera /></button><button className={`nav-icon sound-button ${musicOn ? 'sound-active' : ''}`} aria-label={musicOn ? 'Turn chimes off' : 'Hear campus chimes'} onClick={toggleMusic}>{musicOn ? <AudioLines /> : <Music2 />}</button></div></header><div className="hero-content"><div className="season-badge"><Sparkles size={14} /> MBCCET <span>·</span> Season&apos;s Greetings <Sparkles size={14} /></div><h1 className="hero-title"><span>Merry</span><span>Christmas</span></h1><ChristmasCountdown /><div className="hero-memory"><img className="hero-memory-photo" src={campus} alt="MBC campus dressed for the Christmas season" /><img className="hero-memory-frame" src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Merry%20Christmas-bsUJEytt8OEyZ3xcjPVM1RKcasoLnQ.png" alt="" aria-hidden="true" /><span className="hero-memory-caption">A Christmas on the hill</span></div><div className="hero-side-note"><span className="note-star">✦</span><p>Share the warmth of the season from the hills of Peermade. Write a wish, frame a memory, and watch the snow fall on campus.</p><div className="note-rule" /><span className="note-small">A season of joy · 2026</span></div><button className="chimes-callout" onClick={toggleMusic}><span className="play-ring"><span>{musicOn ? 'Ⅱ' : '▶'}</span></span><span className="chimes-label">{musicOn ? 'CAMPUS CHIMES' : 'HEAR THE CAMPUS CHIMES'}<small>{musicOn ? 'NOW PLAYING' : 'A LITTLE HOLIDAY MAGIC'}</small></span></button><div className="hero-ctas"><button className="primary-button" onClick={() => setWishOpen(true)}><PencilLine size={16} /> {copy.write}</button><button className="outline-button" onClick={() => openStudio()}><Camera size={17} /> Create Christmas Story Frame</button></div><div className="hero-stats"><div><strong>{entries.length}</strong><span>{language === 'ml' ? 'ആശംസകൾ' : 'Total wishes'}</span></div><i /><div><strong>{stats.students}</strong><span>Students</span></div><i /><div><strong>{stats.alumni}</strong><span>Alumni</span></div><i /><div><strong>{stats.faculty}</strong><span>Faculty</span></div></div><a className="scroll-hint" href="#diary-wall" aria-label="Scroll to diary wall"><ChevronDown /></a></div></section><div className="motto-ribbon"><span>✦</span><p>MY LORD AND MY GOD</p><i /> <p>PEERMADE</p><span>✦</span></div><section className="wall-section" id="diary-wall"><div className="section-heading"><p className="eyebrow"><Snowflake size={14} /> Notes from our MBC family</p><h2>A little <em>Christmas</em> stays with you.</h2><p>Handwritten warmth from every corner of campus, gathered here beneath one winter sky.</p></div>{featuredWish && <section className="featured-wish"><div className="featured-photo"><img src={featuredWish.photo} alt={`${featuredWish.name}'s featured Christmas memory`} loading="lazy" /></div><div><p className="eyebrow"><Sparkles size={14} /> Wish of the Day</p><blockquote>“{featuredWish.wish}”</blockquote><p className="featured-author">{featuredWish.name} · {featuredWish.department}</p><a href={`/wish/${featuredWish.id}`} className="text-link">Open and share this wish ↗</a></div></section>}<section className="leaderboard"><div><p className="eyebrow">MBC departments</p><h3>Joy across campus</h3></div><div className="leaderboard-bars">{departmentCounts.map((item) => <div className="leaderboard-row" key={item.department}><span>{item.department}</span><div className="leaderboard-track"><i style={{ width: `${Math.max(item.count ? 8 : 0, entries.length ? (item.count / Math.max(departmentCounts[0]?.count || 1, 1)) * 100 : 0)}%` }} /></div><b>{item.count}</b></div>)}</div></section><div className="wall-tools"><div className="view-switch" role="group" aria-label="Choose wall view"><button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')}>{copy.grid}</button><button className={view === 'tree' ? 'active' : ''} onClick={() => setView('tree')}>{copy.tree}</button></div><span>{entries.length} wishes shared</span></div><div className="filter-bar"><div className="filter-pills" role="group" aria-label="Filter wishes by role">{['All Wishes', ...roles].map((item) => <button key={item} className={roleFilter === item ? 'active' : ''} onClick={() => setRoleFilter(item)}>{item === 'All Wishes' ? item : `${roleEmoji[item as Role]} ${item}s`}</button>)}</div><label className="department-filter"><span className="sr-only">Filter by department</span><select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}><option>All Departments</option>{departments.map((dept) => <option key={dept}>{dept}</option>)}</select><ChevronDown size={15} /></label><label className="search-box"><Search size={16} /><span className="sr-only">Search wishes</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a wish…" /></label></div>{wallError && <p className="wall-status" role="status">{wallError}</p>}{filtered.length ? view === 'grid' ? <div className="wish-grid">{filtered.map((entry) => <EntryCard key={entry.id} entry={entry} onReact={react} onFrame={openStudio} onPhoto={setLightbox} onReport={report} onEdit={editWish} onDelete={deleteWish} onOpen={setSelectedWish} />)}</div> : <div className="wish-tree" aria-label="Christmas wish tree">{filtered.map((entry, index) => <button key={entry.id} className="tree-ornament" style={{ left: `${20 + ((index * 37) % 61)}%`, top: `${12 + ((index * 23) % 72)}%` }} onClick={() => setSelectedWish(entry)} aria-label={`Open wish from ${entry.name}`}>{roleEmoji[entry.role]}</button>)}</div> : <div className="empty-state"><Snowflake /><h3>No wishes found just yet</h3><p>Try another search, or be the first to share a little holiday joy.</p><button className="primary-button" onClick={() => setWishOpen(true)}>Write the first wish</button></div>}<div className="wall-signoff"><span>❄</span><p>Every wish is a little light.</p><span>❄</span></div></section>{events.length > 0 && <section className="events-strip" aria-label="Campus Christmas events"><p className="eyebrow">Gather with the MBC family</p><h2>Christmas on campus</h2><div className="event-list">{events.map((event) => <article key={event.id}><CalendarClock size={18} /><div><strong>{event.title}</strong><span>{new Date(event.eventDate).toLocaleString()} · {event.venue}</span></div></article>)}</div></section>}<section className="about-strip" id="about"><div className="about-image"><img src={campus} alt="Mar Baselios Christian College campus in Peermade" /></div><div className="about-copy"><p className="eyebrow">A Christmas on the hill</p><h2>Where every season feels like <em>coming home.</em></h2><p>From our hilltop campus in Peermade, the MBCCET family sends you warmth, wonder, and the happiest of holidays — wherever you are in the world.</p><button className="text-link" onClick={() => setWishOpen(true)}>Leave your note <span>↗</span></button></div><div className="about-seal"><img src={crest} alt="MBCCET official college crest" /><span>MY LORD<br />AND MY GOD</span></div></section><JoinQr /><div className="sticky-actions"><button className="primary-button" onClick={() => setWishOpen(true)}><PencilLine size={16} /> Write</button><button className="outline-button" onClick={() => openStudio()}><Camera size={16} /> Frame</button></div><footer className="site-footer"><div className="footer-brand"><span className="footer-crest"><img src={crest} alt="MBCCET crest" /></span><div><strong>Mar Baselios Christian College</strong><span>of Engineering and Technology · Peermade</span></div></div><p className="footer-motto">“My Lord and My God”</p><p className="footer-blessing">Merry Christmas &amp; a blessed New Year <span>✦</span></p><span className="copyright">Made with warmth in the hills of Peermade · 2026 · <a href="/admin">Admin</a></span></footer>{wishOpen && <WishModal onClose={() => setWishOpen(false)} onSubmit={submitEntry} />}{studioOpen && <FrameStudio key={studioEntry?.id || 'new-frame'} entry={studioEntry} onClose={() => setStudioOpen(false)} />}{selectedWish && <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedWish(null) }}><section className="dialog wish-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button className="close-button" onClick={() => setSelectedWish(null)} aria-label="Close wish"><X /></button><img src={selectedWish.photo} alt="" /><p className="eyebrow">{selectedWish.role} · {selectedWish.department}</p><h2 id="detail-title">{selectedWish.name}</h2><blockquote>{selectedWish.wish}</blockquote><a className="primary-button" href={`/wish/${selectedWish.id}`}>Copyable wish page ↗</a></section></div>}{lightbox && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo preview" onMouseDown={(e) => { if (e.target === e.currentTarget) setLightbox('') }}><button className="close-button" onClick={() => setLightbox('')} aria-label="Close photo"><X /></button><img src={lightbox} alt="Full-size Christmas memory" /><button className="lightbox-prev" onClick={() => setLightbox('')} aria-label="Close photo preview"><ChevronLeft /></button><button className="lightbox-next" onClick={() => setLightbox('')} aria-label="Close photo preview"><ChevronRight /></button></div>}</main>
}
