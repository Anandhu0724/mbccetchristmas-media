'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export function ShareWish({ wishId }: { wishId: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/wish/${wishId}`); setCopied(true); window.setTimeout(() => setCopied(false), 1800) } catch { setCopied(false) }
  }
  return <button className="primary-button" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Link copied' : 'Copy link'}</button>
}
