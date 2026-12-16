export type Role = 'Student' | 'Alumni' | 'Faculty'
export type Department = 'S&H' | 'CSE' | 'CSE (AI)' | 'ECE' | 'EEE' | 'CE' | 'ME'
export type Reaction = '🎄' | '❤️' | '🎅' | '✨'
export type DiaryEntry = {
  id: string
  name: string
  role: Role
  department: Department
  year?: string
  batch?: string
  position?: string
  wish: string
  photo: string
  createdAt: string
  reactions: Record<Reaction, number>
}

export const departments: Department[] = ['S&H', 'CSE', 'CSE (AI)', 'ECE', 'EEE', 'CE', 'ME']
export const reactions: Reaction[] = ['🎄', '❤️', '🎅', '✨']
const key = 'mbccet-christmas-diary-v1'
const defaults: DiaryEntry[] = [
  { id: 'sample-1', name: 'Ananya Mathew', role: 'Student', department: 'CSE', year: '2nd Year', wish: 'May every little light remind us how bright this community shines. Wishing my MBC family a Christmas full of laughter, love and new beginnings!', photo: '/mbc-campus.jpg', createdAt: '2026-12-16T10:30:00.000Z', reactions: { '🎄': 12, '❤️': 18, '🎅': 4, '✨': 9 } },
  { id: 'sample-2', name: 'Arjun Thomas', role: 'Student', department: 'ECE', year: '4th Year', wish: 'One last Christmas on this hill, and a lifetime of memories to take with me. Merry Christmas, everyone!', photo: '/mbc-campus.jpg', createdAt: '2026-12-15T14:15:00.000Z', reactions: { '🎄': 8, '❤️': 21, '🎅': 6, '✨': 11 } },
  { id: 'sample-3', name: 'Meera Joseph', role: 'Student', department: 'CSE (AI)', year: '1st Year', wish: 'My first Christmas at MBC and already it feels like home. May your holidays be merry and your cocoa extra sweet!', photo: '/mbc-campus.jpg', createdAt: '2026-12-14T09:20:00.000Z', reactions: { '🎄': 15, '❤️': 12, '🎅': 7, '✨': 13 } },
  { id: 'sample-4', name: 'Nikhil Varghese', role: 'Alumni', department: 'ME', batch: 'Class of 2022', wish: 'Sending warm wishes from wherever life has taken us. The friendships made here are the best gift I ever received.', photo: '/mbc-campus.jpg', createdAt: '2026-12-13T16:05:00.000Z', reactions: { '🎄': 19, '❤️': 25, '🎅': 3, '✨': 14 } },
  { id: 'sample-5', name: 'Dr. Lissy Thomas', role: 'Faculty', department: 'S&H', position: 'Associate Professor', wish: 'May the joy of Christmas bring peace to every home and curiosity, kindness, and courage to every student. Blessed holidays!', photo: '/mbc-campus.jpg', createdAt: '2026-12-12T11:45:00.000Z', reactions: { '🎄': 22, '❤️': 16, '🎅': 5, '✨': 17 } },
  { id: 'sample-6', name: 'Fathima Azeez', role: 'Student', department: 'CE', year: '3rd Year', wish: 'Here is to late-night study sessions, kind friends, and the magic of Christmas on campus. Season’s greetings, MBC!', photo: '/mbc-campus.jpg', createdAt: '2026-12-11T08:00:00.000Z', reactions: { '🎄': 10, '❤️': 14, '🎅': 8, '✨': 6 } },
]

export function getEntries(): DiaryEntry[] {
  if (typeof window === 'undefined') return defaults
  try {
    const saved = window.localStorage.getItem(key)
    if (!saved) {
      window.localStorage.setItem(key, JSON.stringify(defaults))
      return defaults
    }
    const parsed = JSON.parse(saved) as DiaryEntry[]
    return Array.isArray(parsed) ? parsed : defaults
  } catch {
    return defaults
  }
}

export function addEntry(entry: DiaryEntry): DiaryEntry[] {
  const next = [entry, ...getEntries()]
  window.localStorage.setItem(key, JSON.stringify(next))
  return next
}

export function addReaction(id: string, reaction: Reaction): DiaryEntry[] {
  const next = getEntries().map((entry) => entry.id === id ? { ...entry, reactions: { ...entry.reactions, [reaction]: (entry.reactions[reaction] ?? 0) + 1 } } : entry)
  window.localStorage.setItem(key, JSON.stringify(next))
  return next
}
