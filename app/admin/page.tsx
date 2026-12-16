import type { Metadata } from 'next'
import AdminDashboard from '@/components/admin-dashboard'

export const metadata: Metadata = { title: 'Admin | MBC Christmas Diary', robots: { index: false, follow: false } }

export default function AdminPage() {
  return <AdminDashboard />
}
