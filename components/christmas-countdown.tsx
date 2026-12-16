'use client'

import { useEffect, useState } from 'react'

type TimeLeft = { days: number; hours: number; minutes: number; seconds: number; christmas: boolean }
function getTimeLeft(): TimeLeft {
  const now = new Date()
  const target = new Date(now.getFullYear(), 11, 25, 0, 0, 0)
  if (now >= target) target.setFullYear(target.getFullYear() + 1)
  const diff = target.getTime() - now.getTime()
  return { days: Math.floor(diff / 86_400_000), hours: Math.floor((diff / 3_600_000) % 24), minutes: Math.floor((diff / 60_000) % 60), seconds: Math.floor((diff / 1000) % 60), christmas: now.getMonth() === 11 && now.getDate() === 25 }
}

export function ChristmasCountdown() {
  const [time, setTime] = useState<TimeLeft | null>(null)
  useEffect(() => { setTime(getTimeLeft()); const timer = window.setInterval(() => setTime(getTimeLeft()), 1000); return () => window.clearInterval(timer) }, [])
  if (!time) return <div className="christmas-countdown" aria-label="Countdown to Christmas">Christmas is coming</div>
  if (time.christmas) return <div className="christmas-countdown">Merry Christmas from MBC! 🎅</div>
  return <div className="christmas-countdown" aria-label={`${time.days} days, ${time.hours} hours, ${time.minutes} minutes and ${time.seconds} seconds until Christmas`}><span>{time.days}<small>days</small></span><b>:</b><span>{String(time.hours).padStart(2, '0')}<small>hours</small></span><b>:</b><span>{String(time.minutes).padStart(2, '0')}<small>minutes</small></span><b>:</b><span>{String(time.seconds).padStart(2, '0')}<small>seconds</small></span></div>
}
