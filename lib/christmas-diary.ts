export type Role = 'Student' | 'Alumni' | 'Faculty'
export type Department = 'S&H' | 'CSE' | 'CSE (AI)' | 'ECE' | 'EEE' | 'CE' | 'ME' | 'Office'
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
  owned?: boolean
  featured?: boolean
}

export const departments: Department[] = ['S&H', 'CSE', 'CSE (AI)', 'ECE', 'EEE', 'CE', 'ME', 'Office']
export const reactions: Reaction[] = ['🎄', '❤️', '🎅', '✨']

export function getDeviceToken(): string {
  const key = 'mbccet-christmas-device-token'
  let token = window.localStorage.getItem(key)
  if (!token) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (value) => value.toString(16).padStart(2, '0')).join('')
    window.localStorage.setItem(key, token)
  }
  return token
}
