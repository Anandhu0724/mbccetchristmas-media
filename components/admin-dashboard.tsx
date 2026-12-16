'use client'

import { useState } from 'react'
import { CalendarPlus, Eye, EyeOff, Pin, Trash2 } from 'lucide-react'

type Wish = { id: string; name: string; role: string; department: string; wish: string; hidden: boolean; featured: boolean; reports: number }
type EventItem = { id: string; title: string; eventDate: string; venue: string }

export default function AdminDashboard() {
  const [pin, setPin] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [wishes, setWishes] = useState<Wish[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState('')
  const [venue, setVenue] = useState('')
  const [eventDate, setEventDate] = useState('')

  const request = async (body?: object) => {
    const response = await fetch('/api/admin', { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Admin request failed.')
    return result
  }
  const login = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('')
    try { const result = await request(); setWishes(result.wishes); setEvents(result.events); setAuthenticated(true) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not verify PIN.') }
    finally { setBusy(false) }
  }
  const mutate = async (body: object) => {
    setBusy(true); setError('')
    try { await request(body); const result = await request(); setWishes(result.wishes); setEvents(result.events) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save changes.') }
    finally { setBusy(false) }
  }
  const addEvent = async (event: React.FormEvent) => {
    event.preventDefault()
    await mutate({ action: 'event', title, venue, eventDate: new Date(eventDate).toISOString() })
    setTitle(''); setVenue(''); setEventDate('')
  }

  if (!authenticated) return <main className="admin-page"><form className="admin-login" onSubmit={login}><img src="/mbc-college-crest.png" alt="MBC crest" /><p className="eyebrow">MBC Christmas Diary</p><h1>Admin access</h1><p>Enter the private PIN configured for this site.</p><label htmlFor="admin-pin">Admin PIN</label><input id="admin-pin" type="password" autoComplete="current-password" value={pin} onChange={(event) => setPin(event.target.value)} minLength={6} required /><button className="primary-button" disabled={busy}>{busy ? 'Checking…' : 'Unlock admin'}</button>{error && <p role="alert" className="form-error">{error}</p>}<a href="/">Back to the Christmas Wall</a></form></main>

  return <main className="admin-page"><div className="admin-shell"><header><div><p className="eyebrow">MBC Christmas Diary</p><h1>Wall & events</h1></div><a href="/">View the wall</a><button className="secondary-button" onClick={() => { setAuthenticated(false); setPin('') }}>Lock</button></header>{error && <p role="alert" className="form-error">{error}</p>}<section className="admin-section"><h2>Campus events</h2><form className="event-form" onSubmit={addEvent}><input aria-label="Event title" placeholder="Event name" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} required /><input aria-label="Venue" placeholder="Venue" value={venue} onChange={(event) => setVenue(event.target.value)} maxLength={120} required /><input aria-label="Event date and time" type="datetime-local" value={eventDate} onChange={(event) => setEventDate(event.target.value)} required /><button className="primary-button" disabled={busy}><CalendarPlus size={16} /> Add event</button></form><ul className="admin-events">{events.map((item) => <li key={item.id}><span><strong>{item.title}</strong><small>{new Date(item.eventDate).toLocaleString()} · {item.venue}</small></span><button aria-label={`Delete ${item.title}`} onClick={() => void mutate({ action: 'event', operation: 'delete', id: item.id })}><Trash2 size={16} /></button></li>)}</ul></section><section className="admin-section"><h2>Community wishes <span>{wishes.length}</span></h2><div className="admin-wishes">{wishes.map((wish) => <article key={wish.id}><div><strong>{wish.name}</strong><small>{wish.role} · {wish.department} · {wish.reports} reports</small><p>{wish.wish}</p></div><div className="admin-actions"><button aria-label={wish.hidden ? 'Show wish' : 'Hide wish'} title={wish.hidden ? 'Show' : 'Hide'} onClick={() => void mutate({ action: 'wish', operation: 'hide', id: wish.id, value: !wish.hidden })}>{wish.hidden ? <Eye size={17} /> : <EyeOff size={17} />}</button><button aria-label={wish.featured ? 'Unfeature wish' : 'Feature wish of the day'} title={wish.featured ? 'Unfeature' : 'Feature'} onClick={() => void mutate({ action: 'wish', operation: 'feature', id: wish.id, value: !wish.featured })}><Pin size={17} /></button><button aria-label="Delete wish" title="Delete" onClick={() => window.confirm('Permanently delete this wish?') && void mutate({ action: 'wish', operation: 'delete', id: wish.id })}><Trash2 size={17} /></button></div></article>)}</div></section></div></main>
}
