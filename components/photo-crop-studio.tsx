'use client'

import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { ArrowDown, Camera, Share2, X } from 'lucide-react'
import type { DiaryEntry } from '@/lib/christmas-diary'

type PhotoCropStudioProps = {
  entry?: DiaryEntry
  onClose: () => void
}

type FrameFormat = 'post' | 'story'
type PhotoFilter = 'Original' | 'Warm' | 'Cool' | 'B&W' | 'Vintage' | 'Vivid' | 'Fade' | 'Festive'
type ImageAdjustments = { brightness: number; contrast: number; colour: number; filter: PhotoFilter }
type FrameRenderOptions = ImageAdjustments & {
  frame: HTMLImageElement | null
  photo: HTMLImageElement | null
  format: FrameFormat
  zoom: number
  offset: { x: number; y: number }
  rotation: number
  name: string
  showName: boolean
}

const frameWidth = 1080
const frameHeight = 1350
const photoWindow = { x: 314, y: 306, width: 429, height: 782 }
const filters: PhotoFilter[] = ['Original', 'Warm', 'Cool', 'B&W', 'Vintage', 'Vivid', 'Fade', 'Festive']

function compressImage(file: File, maxSize = 1800): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const sourceUrl = URL.createObjectURL(file)
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(sourceUrl)
        reject(new Error('This image could not be processed.'))
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const result = canvas.toDataURL('image/webp', 0.9)
      URL.revokeObjectURL(sourceUrl)
      resolve(result)
    }
    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl)
      reject(new Error('This image could not be loaded.'))
    }
    image.src = sourceUrl
  })
}

function filteredPhoto(image: HTMLImageElement, adjustments: ImageAdjustments): HTMLCanvasElement {
  const layer = document.createElement('canvas')
  layer.width = image.naturalWidth || image.width
  layer.height = image.naturalHeight || image.height
  const context = layer.getContext('2d', { willReadFrequently: true })
  if (!context) return layer
  context.drawImage(image, 0, 0, layer.width, layer.height)
  try {
    const pixels = context.getImageData(0, 0, layer.width, layer.height)
    const data = pixels.data
    const contrastPresets: Partial<Record<PhotoFilter, number>> = { Vintage: 0.9, Vivid: 1.15, Fade: 0.82 }
    const saturationPresets: Partial<Record<PhotoFilter, number>> = { Vintage: 0.75, Vivid: 1.3, Festive: 1.12 }
    const contrast = (adjustments.contrast / 100) * (contrastPresets[adjustments.filter] ?? 1)
    const saturation = (adjustments.colour / 100) * (saturationPresets[adjustments.filter] ?? 1)
    const brightness = adjustments.brightness + (adjustments.filter === 'Fade' ? 12 : 0)

    for (let index = 0; index < data.length; index += 4) {
      let red = data[index]
      let green = data[index + 1]
      let blue = data[index + 2]
      if (adjustments.filter === 'B&W') {
        const gray = red * 0.299 + green * 0.587 + blue * 0.114
        red = gray
        green = gray
        blue = gray
      } else if (adjustments.filter === 'Warm' || adjustments.filter === 'Festive' || adjustments.filter === 'Vintage') {
        red += adjustments.filter === 'Vintage' ? 13 : 10
        blue -= adjustments.filter === 'Vintage' ? 16 : 8
      } else if (adjustments.filter === 'Cool') {
        red -= 8
        blue += 12
      }
      const luminance = red * 0.299 + green * 0.587 + blue * 0.114
      red = ((luminance + (red - luminance) * saturation - 128) * contrast + 128) * (1 + brightness / 100)
      green = ((luminance + (green - luminance) * saturation - 128) * contrast + 128) * (1 + brightness / 100)
      blue = ((luminance + (blue - luminance) * saturation - 128) * contrast + 128) * (1 + brightness / 100)
      data[index] = Math.max(0, Math.min(255, red))
      data[index + 1] = Math.max(0, Math.min(255, green))
      data[index + 2] = Math.max(0, Math.min(255, blue))
    }
    context.putImageData(pixels, 0, 0)
  } catch {
    return layer
  }
  return layer
}

function renderFrame(canvas: HTMLCanvasElement, options: FrameRenderOptions) {
  const { frame, photo, format, zoom, offset, rotation, name, showName } = options
  const context = canvas.getContext('2d')
  if (!context) return
  const story = format === 'story'
  const height = story ? 1920 : frameHeight
  const frameTop = story ? (height - frameHeight) / 2 : 0
  const window = { ...photoWindow, y: photoWindow.y + frameTop }
  canvas.width = frameWidth
  canvas.height = height
  context.clearRect(0, 0, frameWidth, height)

  if (story) {
    const background = context.createLinearGradient(0, 0, 0, height)
    background.addColorStop(0, '#26090a')
    background.addColorStop(0.5, '#7c191a')
    background.addColorStop(1, '#26090a')
    context.fillStyle = background
    context.fillRect(0, 0, frameWidth, height)
  }

  if (frame) context.drawImage(frame, 0, frameTop, frameWidth, frameHeight)

  context.save()
  context.beginPath()
  context.rect(window.x, window.y, window.width, window.height)
  context.clip()

  if (photo) {
    const layer = filteredPhoto(photo, options)
    const scale = Math.max(window.width / layer.width, window.height / layer.height) * zoom
    const imageWidth = layer.width * scale
    const imageHeight = layer.height * scale
    const angle = (rotation * Math.PI) / 180
    const rotatedWidth = Math.abs(imageWidth * Math.cos(angle)) + Math.abs(imageHeight * Math.sin(angle))
    const rotatedHeight = Math.abs(imageWidth * Math.sin(angle)) + Math.abs(imageHeight * Math.cos(angle))
    const maxX = Math.max(0, (rotatedWidth - window.width) / 2)
    const maxY = Math.max(0, (rotatedHeight - window.height) / 2)
    const x = Math.max(-maxX, Math.min(maxX, offset.x))
    const y = Math.max(-maxY, Math.min(maxY, offset.y))
    context.translate(window.x + window.width / 2 + x, window.y + window.height / 2 + y)
    context.rotate(angle)
    context.drawImage(layer, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight)

    if (showName && name.trim()) {
      context.shadowColor = 'rgba(0, 0, 0, 0.72)'
      context.shadowBlur = 12
      context.shadowOffsetY = 3
      context.fillStyle = '#fff8e8'
      context.textAlign = 'center'
      context.textBaseline = 'bottom'
      context.font = '46px "Mountains of Christmas", Georgia, serif'
      context.fillText(name.trim().slice(0, 60), 0, window.height / 2 - 28, window.width - 36)
    }
  } else {
    context.fillStyle = '#d9d1c2'
    context.fillRect(window.x, window.y, window.width, window.height)
  }
  context.restore()
}

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('The framed photo could not be created.')), 'image/png')
  })
}

export function PhotoCropStudio({ entry, onClose }: PhotoCropStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const frameRef = useRef<HTMLImageElement | null>(null)
  const pointerRef = useRef<{ x: number; y: number } | null>(null)
  const [photo, setPhoto] = useState(entry?.photo && entry.photo !== '/mbc-campus.jpg' ? entry.photo : '')
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [rotation, setRotation] = useState(0)
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(100)
  const [colour, setColour] = useState(100)
  const [filter, setFilter] = useState<PhotoFilter>('Original')
  const [format, setFormat] = useState<FrameFormat>('post')
  const [name, setName] = useState(entry?.name ?? '')
  const [showName, setShowName] = useState(Boolean(entry?.name))
  const [ready, setReady] = useState(false)
  const [frameReady, setFrameReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const frame = new Image()
    frame.onload = () => {
      frameRef.current = frame
      setFrameReady(true)
    }
    frame.onerror = () => setError('The Christmas frame could not be loaded.')
    frame.src = '/mbc-frame.png'
    return () => {
      frame.onload = null
      frame.onerror = null
    }
  }, [])

  useEffect(() => {
    if (!photo) {
      imageRef.current = null
      setReady(false)
      return
    }
    let active = true
    const image = new Image()
    if (photo.startsWith('http')) image.crossOrigin = 'anonymous'
    image.onload = () => {
      if (!active) return
      imageRef.current = image
      setReady(true)
      setError('')
    }
    image.onerror = () => {
      if (!active) return
      setReady(false)
      setError('This photo could not be opened. Please choose another image.')
    }
    image.src = photo
    return () => {
      active = false
      image.onload = null
      image.onerror = null
    }
  }, [photo])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !frameReady) return
    renderFrame(canvas, {
      frame: frameRef.current,
      photo: ready ? imageRef.current : null,
      format,
      zoom,
      offset,
      rotation,
      brightness,
      contrast,
      colour,
      filter,
      name,
      showName,
    })
  }, [ready, frameReady, zoom, offset, rotation, brightness, contrast, colour, filter, format, name, showName])

  const handleFile = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file to continue.')
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Choose an image smaller than 20 MB.')
      return
    }
    try {
      setError('')
      setZoom(1)
      setOffset({ x: 0, y: 0 })
      setRotation(0)
      setPhoto(await compressImage(file))
    } catch {
      setError('This image could not be loaded. Please choose another one.')
    }
  }

  const getExportCanvas = () => {
    if (!ready || !frameReady) return null
    const canvas = exportCanvasRef.current ?? document.createElement('canvas')
    exportCanvasRef.current = canvas
    renderFrame(canvas, {
      frame: frameRef.current,
      photo: imageRef.current,
      format,
      zoom,
      offset,
      rotation,
      brightness,
      contrast,
      colour,
      filter,
      name,
      showName,
    })
    return canvas
  }

  const download = async () => {
    const canvas = getExportCanvas()
    if (!canvas) return
    try {
      const blob = await canvasBlob(canvas)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.download = `mbc-christmas-${format === 'story' ? 'story' : 'post'}.png`
      link.href = url
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError('The framed photo could not be downloaded. Please try another image.')
    }
  }

  const share = async () => {
    const canvas = getExportCanvas()
    if (!canvas) return
    try {
      const blob = await canvasBlob(canvas)
      const file = new File([blob], `mbc-christmas-${format}.png`, { type: 'image/png' })
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: 'MBC Christmas memory', text: 'A Christmas memory from the MBC family.', files: [file] })
      } else {
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.download = file.name
        link.href = url
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === 'AbortError') return
      setError('Sharing is unavailable right now. Use Download instead.')
    }
  }

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!ready) return
    const canvas = event.currentTarget
    const bounds = canvas.getBoundingClientRect()
    const scale = frameWidth / bounds.width
    const x = (event.clientX - bounds.left) * scale
    const y = (event.clientY - bounds.top) * scale
    const windowTop = photoWindow.y + (format === 'story' ? (1920 - frameHeight) / 2 : 0)
    if (x < photoWindow.x || x > photoWindow.x + photoWindow.width || y < windowTop || y > windowTop + photoWindow.height) return
    canvas.setPointerCapture(event.pointerId)
    pointerRef.current = { x: event.clientX, y: event.clientY }
  }

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const previous = pointerRef.current
    const canvas = canvasRef.current
    if (!previous || !canvas) return
    const bounds = canvas.getBoundingClientRect()
    const scale = frameWidth / bounds.width
    setOffset((current) => ({
      x: current.x + (event.clientX - previous.x) * scale,
      y: current.y + (event.clientY - previous.y) * scale,
    }))
    pointerRef.current = { x: event.clientX, y: event.clientY }
  }

  const handleWheel = (event: WheelEvent<HTMLCanvasElement>) => {
    if (!ready) return
    event.preventDefault()
    setZoom((current) => Math.max(1, Math.min(4, current - event.deltaY * 0.002)))
  }

  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="dialog studio-dialog photo-crop-dialog" role="dialog" aria-modal="true" aria-labelledby="photo-crop-title">
        <button className="close-button" onClick={onClose} aria-label="Close frame editor"><X /></button>
        <p className="eyebrow">A photo from the MBC family</p>
        <h2 id="photo-crop-title">Frame your photo</h2>
        <p className="dialog-subtitle">Place your memory inside the Christmas frame, adjust the look, then save or share the finished image.</p>
        <div className="photo-crop-layout">
          <div className="photo-crop-preview" data-format={format}>
            <canvas
              ref={canvasRef}
              data-format={format}
              aria-label={ready ? 'Christmas frame preview. Drag the photo window to reposition your image.' : 'Christmas frame preview. Choose a photo to begin.'}
              tabIndex={0}
              onKeyDown={(event) => {
                const step = event.shiftKey ? 20 : 5
                if (event.key === 'ArrowLeft') setOffset((current) => ({ ...current, x: current.x - step }))
                else if (event.key === 'ArrowRight') setOffset((current) => ({ ...current, x: current.x + step }))
                else if (event.key === 'ArrowUp') setOffset((current) => ({ ...current, y: current.y - step }))
                else if (event.key === 'ArrowDown') setOffset((current) => ({ ...current, y: current.y + step }))
                else return
                event.preventDefault()
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => { pointerRef.current = null }}
              onPointerCancel={() => { pointerRef.current = null }}
              onWheel={handleWheel}
            />
            {!ready && <div className="photo-crop-empty"><Camera aria-hidden="true" /><span>Choose a photo to fill the frame</span></div>}
          </div>
          <div className="photo-crop-controls">
            <label className="field-label" htmlFor="photo-crop-upload">Choose a photo<input id="photo-crop-upload" className="form-input file-input" type="file" accept="image/*" capture="environment" onChange={(event) => void handleFile(event.target.files?.[0])} /></label>
            <div className="frame-control-row">
              <span className="field-label">Output format</span>
              <div className="frame-format-options" role="group" aria-label="Output format">
                <button type="button" className={`frame-format-option ${format === 'post' ? 'selected' : ''}`} aria-pressed={format === 'post'} onClick={() => setFormat('post')}>Post 4:5</button>
                <button type="button" className={`frame-format-option ${format === 'story' ? 'selected' : ''}`} aria-pressed={format === 'story'} onClick={() => setFormat('story')}>Story 9:16</button>
              </div>
            </div>
            <label className="field-label" htmlFor="photo-crop-zoom">Zoom <span>{zoom.toFixed(1)}×</span><input id="photo-crop-zoom" type="range" min="1" max="4" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} disabled={!ready} /></label>
            <p className="crop-help">Drag inside the photo window to reposition, or focus the preview and use arrow keys. Scroll over it to zoom.</p>
            <label className="field-label" htmlFor="photo-crop-rotate">Rotate <span>{rotation}°</span><input id="photo-crop-rotate" type="range" min="-45" max="45" step="1" value={rotation} onChange={(event) => setRotation(Number(event.target.value))} disabled={!ready} /></label>
            <div className="frame-control-row">
              <span className="field-label">Photo filter</span>
              <div className="photo-filter-options" role="group" aria-label="Photo filter">
                {filters.map((item) => <button key={item} type="button" className={`photo-filter-option ${filter === item ? 'selected' : ''}`} aria-pressed={filter === item} onClick={() => setFilter(item)} disabled={!ready}>{item}</button>)}
              </div>
            </div>
            <label className="field-label" htmlFor="photo-crop-brightness">Brightness <span>{brightness}</span><input id="photo-crop-brightness" type="range" min="-40" max="40" step="1" value={brightness} onChange={(event) => setBrightness(Number(event.target.value))} disabled={!ready} /></label>
            <label className="field-label" htmlFor="photo-crop-contrast">Contrast <span>{contrast}%</span><input id="photo-crop-contrast" type="range" min="50" max="150" step="1" value={contrast} onChange={(event) => setContrast(Number(event.target.value))} disabled={!ready} /></label>
            <label className="field-label" htmlFor="photo-crop-colour">Colour <span>{colour}%</span><input id="photo-crop-colour" type="range" min="0" max="200" step="1" value={colour} onChange={(event) => setColour(Number(event.target.value))} disabled={!ready} /></label>
            <label className="frame-name-toggle" htmlFor="photo-crop-name-toggle"><input id="photo-crop-name-toggle" type="checkbox" checked={showName} onChange={(event) => setShowName(event.target.checked)} disabled={!ready} /><span>Name on photo</span></label>
            {showName && <label className="field-label" htmlFor="photo-crop-name">Name on photo<input id="photo-crop-name" className="form-input" value={name} onChange={(event) => setName(event.target.value.slice(0, 60))} maxLength={60} placeholder="Add a name" disabled={!ready} /></label>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="frame-action-row">
              <button className="primary-button" onClick={() => void download()} disabled={!ready || !frameReady}><ArrowDown /> Download framed photo</button>
              <button className="frame-share-button" onClick={() => void share()} disabled={!ready || !frameReady}><Share2 /> Share</button>
            </div>
            <p className="crop-help">Share opens your phone&apos;s share sheet. On a computer, download and upload it yourself.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
