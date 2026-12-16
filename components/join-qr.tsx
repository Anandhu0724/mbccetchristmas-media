'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function JoinQr() {
  const [source, setSource] = useState('')
  useEffect(() => { let active = true; void QRCode.toDataURL(window.location.origin, { width: 180, margin: 1, color: { dark: '#123b30', light: '#fff9ee' } }).then((value) => { if (active) setSource(value) }); return () => { active = false } }, [])
  return <section className="join-qr" aria-labelledby="join-qr-title"><div><p className="eyebrow">Share the warmth</p><h2 id="join-qr-title">Scan to join the wall</h2><p>Take a little Peermade Christmas with you.</p></div>{source && <img src={source} alt="QR code linking to the MBC Christmas Diary" width={144} height={144} />}</section>
}
