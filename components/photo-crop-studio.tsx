'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowDown, Camera, X } from 'lucide-react'
import type { DiaryEntry } from '@/lib/christmas-diary'

type PhotoCropStudioProps = {
  entry?: DiaryEntry
  onClose: () => void
}

const cropWidth = 540
const cropHeight = 960

function compressImage(file: File, maxSize = 1800): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
      const result = canvas.toDataURL('image/webp', 0.86)
      URL.revokeObjectURL(image.src)
      resolve(result)
    }
    image.onerror = () => reject(new Error('This image could not be loaded.'))
    image.src = URL.createObjectURL(file)
  })
}

export function PhotoCropStudio({ entry, onClose }: PhotoCropStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const pointerRef = useRef<{ x: number; y: number } | null>(null)
  const [photo, setPhoto] = useState(entry?.photo && entry.photo !== '/mbc-campus.jpg' ? entry.photo : '')
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!photo) {
      imageRef.current = null
      setReady(false)
      return
    }
    const image = new Image()
    image.onload = () => {
      imageRef.current = image
      setReady(true)
    }
    image.onerror = () => {
      setReady(false)
      setError('This photo could not be opened. Please choose another image.')
    }
    image.src = photo
    return () => {
      image.onload = null
      image.onerror = null
    }
  }, [photo])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    canvas.width = cropWidth
    canvas.height = cropHeight
    context.fillStyle = '#000000'
    context.fillRect(0, 0, cropWidth, cropHeight)
    const image = imageRef.current
    if (!image || !ready) return
    const baseScale = Math.max(cropWidth / image.width, cropHeight / image.height)
    const scale = baseScale * zoom
    const width = image.width * scale
    const height = image.height * scale
    const maxX = Math.max(0, (width - cropWidth) / 2)
    const maxY = Math.max(0, (height - cropHeight) / 2)
    const xOffset = Math.max(-maxX, Math.min(maxX, offset.x))
    const yOffset = Math.max(-maxY, Math.min(maxY, offset.y))
    context.drawImage(image, (cropWidth - width) / 2 + xOffset, (cropHeight - height) / 2 + yOffset, width, height)
  }, [ready, zoom, offset, photo])

  const handleFile = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file to continue.')
      return
    }
    try {
      setError('')
      setZoom(1)
      setOffset({ x: 0, y: 0 })
      setPhoto(await compressImage(file))
    } catch {
      setError('This image could not be loaded. Please choose another one.')
    }
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || !ready) return
    const link = document.createElement('a')
    link.download = 'mbc-christmas-photo.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!ready) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointerRef.current = { x: event.clientX, y: event.clientY }
  }

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const previous = pointerRef.current
    const canvas = canvasRef.current
    if (!previous || !canvas) return
    const bounds = canvas.getBoundingClientRect()
    const ratio = cropWidth / bounds.width
    setOffset((current) => ({
      x: current.x + (event.clientX - previous.x) * ratio,
      y: current.y + (event.clientY - previous.y) * ratio,
    }))
    pointerRef.current = { x: event.clientX, y: event.clientY }
  }

  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="dialog studio-dialog photo-crop-dialog" role="dialog" aria-modal="true" aria-labelledby="photo-crop-title">
        <button className="close-button" onClick={onClose} aria-label="Close photo editor"><X /></button>
        <p className="eyebrow">A photo from the MBC family</p>
        <h2 id="photo-crop-title">Edit your photo</h2>
        <p className="dialog-subtitle">Upload a photo, drag to position it, and adjust the crop. Your download is just the photo—no frame or logo.</p>
        <div className="photo-crop-layout">
          <div className="photo-crop-controls">
            <label className="field-label" htmlFor="photo-crop-upload">Choose a photo<input id="photo-crop-upload" className="form-input file-input" type="file" accept="image/*" onChange={(event) => void handleFile(event.target.files?.[0])} /></label>
            <label className="field-label" htmlFor="photo-crop-zoom">Zoom <span>{Math.round(zoom * 100)}%</span><input id="photo-crop-zoom" type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} disabled={!ready} /></label>
            <p className="crop-help">Drag the image inside the crop area to reposition it.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" onClick={download} disabled={!ready}><ArrowDown /> Download cropped photo</button>
          </div>
          <div className="photo-crop-preview">
            <canvas
              ref={canvasRef}
              aria-label={ready ? 'Photo crop preview. Drag to reposition.' : 'Black photo crop area. Choose a photo to begin.'}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => { pointerRef.current = null }}
              onPointerCancel={() => { pointerRef.current = null }}
            />
            {!ready && <div className="photo-crop-empty"><Camera aria-hidden="true" /><span>Your photo will appear here</span></div>}
          </div>
        </div>
      </section>
    </div>
  )
}
