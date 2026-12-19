"use client"

import { useEffect, useRef, useState } from "react"
import { Play, Pause, Volume2, VolumeX, Maximize, SkipBack, SkipForward } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { formatDuration, type VideoDTO } from "@/lib/video-types"

interface VideoPlayerProps {
  video: VideoDTO
}

export function VideoPlayer({ video }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const viewCounted = useRef(false)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(video.duration)
  const [buffering, setBuffering] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    viewCounted.current = false
    setCurrentTime(0)
    setError(null)
  }, [video.id])

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) el.play().catch(() => setError("Impossible de lancer la lecture."))
    else el.pause()
  }

  const handleSeek = (value: number[]) => {
    if (videoRef.current) videoRef.current.currentTime = value[0]
    setCurrentTime(value[0])
  }

  const handleSkip = (seconds: number) => {
    const el = videoRef.current
    if (!el) return
    el.currentTime = Math.max(0, Math.min(el.duration || duration, el.currentTime + seconds))
  }

  const handleSpeed = (speed: number) => {
    if (videoRef.current) videoRef.current.playbackRate = speed
    setPlaybackSpeed(speed)
  }

  const toggleMute = () => {
    if (videoRef.current) videoRef.current.muted = !videoRef.current.muted
    setIsMuted((m) => !m)
  }

  const handleFullscreen = () => {
    const container = containerRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null
    const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }
    if (document.fullscreenElement || doc.webkitFullscreenElement) {
      document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.()
    } else {
      container?.requestFullscreen?.() ?? container?.webkitRequestFullscreen?.()
    }
  }

  const handleMouseMove = () => {
    setShowControls(true)
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current)
    controlsTimeout.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setShowControls(false)
    }, 3000)
  }

  // Comptabilise une vue après 3 s de lecture (une seule fois par chargement).
  const handleTimeUpdate = () => {
    const el = videoRef.current
    if (!el) return
    setCurrentTime(el.currentTime)
    if (!viewCounted.current && el.currentTime >= 3) {
      viewCounted.current = true
      fetch(`/api/videos/${video.id}/view`, { method: "POST" }).catch(() => undefined)
    }
  }

  const total = duration || video.duration || 0

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black"
      onMouseMove={handleMouseMove}
      onTouchStart={() => setShowControls((s) => !s)}
    >
      <video
        ref={videoRef}
        key={video.id}
        src={video.streamUrl}
        poster={video.thumbnailUrl ?? undefined}
        className="w-full h-full object-contain bg-black"
        preload="metadata"
        playsInline
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false)
          setShowControls(true)
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || video.duration)}
        onTimeUpdate={handleTimeUpdate}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onError={() => setError("Cette vidéo ne peut pas être lue (fichier introuvable ou format non pris en charge).")}
      />

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center text-sm text-white">
          {error}
        </div>
      )}

      {buffering && !error && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-10 h-10 border-4 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      )}

      {!isPlaying && !error && !buffering && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
          <button
            onClick={togglePlay}
            className="pointer-events-auto w-20 h-20 flex items-center justify-center bg-white/90 hover:bg-white rounded-full transition-all hover:scale-110"
            aria-label="Lire la vidéo"
          >
            <Play className="w-10 h-10 text-primary ml-1" fill="currentColor" />
          </button>
        </div>
      )}

      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="px-4 py-4 space-y-3">
          <div className="space-y-1">
            <Slider value={[currentTime]} max={total || 1} step={1} onValueChange={handleSeek} className="cursor-pointer" />
            <div className="flex items-center justify-between text-xs text-white">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(total)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={() => handleSkip(-10)} aria-label="Reculer de 10 secondes">
                <SkipBack className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Lecture"}>
                {isPlaying ? <Pause className="w-6 h-6" fill="white" /> : <Play className="w-6 h-6" fill="white" />}
              </Button>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={() => handleSkip(10)} aria-label="Avancer de 10 secondes">
                <SkipForward className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={toggleMute} aria-label={isMuted ? "Activer le son" : "Couper le son"}>
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-white hover:bg-white/20 h-8 px-2 text-xs">
                    {playbackSpeed}x
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
                    <DropdownMenuItem key={speed} onClick={() => handleSpeed(speed)} className={speed === playbackSpeed ? "bg-accent" : ""}>
                      {speed}x
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={handleFullscreen} aria-label="Plein écran">
                <Maximize className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
