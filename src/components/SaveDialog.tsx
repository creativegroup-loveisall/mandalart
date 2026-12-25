import { useEffect, useRef, useState } from 'react'
import type { Mandalart } from '../mandalart/model'
import { FORMATS, renderPoster } from '../mandalart/poster'
import { Dialog } from './Dialog'
import { InstagramLink } from './InstagramLink'

interface Props {
  data: Mandalart
  onClose: () => void
}

/** Pick a picture format, look at it, save it. Each format is drawn once, when first chosen. */
export function SaveDialog({ data, onClose }: Props) {
  const [format, setFormat] = useState(FORMATS[0])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState(false)
  const made = useRef<string[]>([])
  const url = urls[format.id]

  useEffect(() => {
    if (url || failed) return
    let current = true
    renderPoster(data, format).then(
      (blob) => {
        if (!current) return
        const next = URL.createObjectURL(blob)
        made.current.push(next)
        setUrls((all) => ({ ...all, [format.id]: next }))
      },
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [data, format, url, failed])

  useEffect(() => {
    const list = made.current
    return () => list.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  return (
    <Dialog label="이미지로 저장" onClose={onClose}>
      <div className="formats" role="group" aria-label="이미지 종류">
        {FORMATS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={f === format}
            onClick={() => {
              setFormat(f)
              setFailed(false)
            }}
          >
            {f.name}
            <small>
              {f.size[0]} × {f.size[1]}
            </small>
          </button>
        ))}
      </div>
      <div className="dialog__picture">
        {url ? (
          <img className="dialog__image" src={url} alt={`완성한 2027 만다라트, ${format.name}`} />
        ) : failed ? (
          <button type="button" className="link" onClick={() => setFailed(false)}>
            이미지를 만들지 못했어요. 다시 만들기
          </button>
        ) : (
          <p role="status">그리는 중이에요</p>
        )}
      </div>
      <p>저장이 안 되면 이미지를 길게 누르거나 오른쪽 클릭해 주세요.</p>
      <div className="dialog__row">
        <button type="button" className="link" onClick={onClose}>
          닫기
        </button>
        <a className="button" href={url} download={format.file} aria-disabled={!url}>
          저장하기
        </a>
        <InstagramLink />
      </div>
    </Dialog>
  )
}
