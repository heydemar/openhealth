import { useEffect, useRef } from 'react'

type Props = {
  file: File
  label: string
  transcript: string
  transcriptId: string
}

export function DictationAudio({ file, label, transcript, transcriptId }: Props) {
  const audio = useRef<HTMLAudioElement>(null)
  const captions = useRef<HTMLTrackElement>(null)

  useEffect(() => {
    const node = audio.current!
    const url = URL.createObjectURL(file)
    node.src = url
    return () => {
      node.pause()
      node.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
  }, [file])

  useEffect(() => {
    const node = audio.current!
    const track = captions.current!
    // The local transcription has no word timestamps. Keep one cue for the whole clip.
    const text = transcript
      .trim()
      .replace(/\s+/gu, ' ')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
    if (!text) return
    let url: string | undefined
    function load() {
      if (!Number.isFinite(node.duration) || node.duration <= 0) return
      const end = new Date(Math.ceil(node.duration * 1000)).toISOString().slice(11, 23)
      const cue = 'WEBVTT\n\n00:00:00.000 --> ' + end + '\n' + text + '\n'
      url = URL.createObjectURL(new Blob([cue], { type: 'text/vtt' }))
      track.src = url
    }
    if (node.readyState >= HTMLMediaElement.HAVE_METADATA) load()
    else node.addEventListener('loadedmetadata', load, { once: true })
    return () => {
      node.removeEventListener('loadedmetadata', load)
      track.removeAttribute('src')
      if (url) URL.revokeObjectURL(url)
    }
  }, [file, transcript])

  return (
    <audio controls preload="metadata" ref={audio} aria-label={label} aria-details={transcriptId}>
      <track ref={captions} kind="captions" srcLang="de" label="Transkript" default />
    </audio>
  )
}
