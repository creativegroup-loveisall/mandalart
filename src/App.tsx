import { useCallback, useEffect, useMemo, useState } from 'react'
import guideArt from './assets/art/guide.svg'
import handle from './assets/art/handle.svg?no-inline'
import redSheep from './assets/art/sheep-red.svg'
import rulesBottom from './assets/art/rules-bottom.svg'
import rulesTop from './assets/art/rules-top.svg'
import sheepArt from './assets/art/sheep-walk.svg?raw'
import titleArt from './assets/art/title.svg'
import { Board } from './components/Board'
import { Dialog } from './components/Dialog'
import { Progress } from './components/Progress'
import { MusicButton } from './components/MusicButton'
import { SaveDialog } from './components/SaveDialog'
import { LOVE, TOTAL, emptyMandalart, filledCount, goalName, type Mandalart } from './mandalart/model'
import { readFromHash, shareUrl } from './mandalart/share'
import { load, save } from './mandalart/storage'
import { josa, petName, slogan, summarize } from './mandalart/summary'

type View = 'write' | 'summary'
type Popup = { kind: 'clear' } | { kind: 'import' } | { kind: 'link'; url: string } | { kind: 'image' }

export default function App() {
  const [mine, setMine] = useState<Mandalart>(load)
  const [shared, setShared] = useState<Mandalart | null>(() => readFromHash())
  const [view, setView] = useState<View>('write')
  const [popup, setPopup] = useState<Popup | null>(null)
  const [toast, setToast] = useState('')

  const data = shared ?? mine
  const filled = filledCount(data)
  const summary = useMemo(() => summarize(data), [data])
  const goal = goalName(data)
  const [lead, , end] = slogan(data)
  const showSummary = shared !== null || view === 'summary'

  useEffect(() => save(mine), [mine])

  useEffect(() => {
    const onHash = () => setShared(readFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2400)
    return () => clearTimeout(t)
  }, [toast])

  const update = useCallback((fn: (m: Mandalart) => Mandalart) => setMine(fn), [])
  const close = () => setPopup(null)

  const copyLink = async () => {
    const url = shareUrl(data)
    try {
      await navigator.clipboard.writeText(url)
      setToast('공유 링크를 복사했어요')
    } catch {
      setPopup({ kind: 'link', url })
    }
  }

  const leaveShared = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    setShared(null)
    setView('write')
  }

  const importShared = () => {
    if (shared) setMine(shared)
    close()
    leaveShared()
  }

  return (
    <main className="stage">
      <header className="part head">
        <img className="head__logo" src={handle} alt="@yongdutable" />
        {shared ? (
          <p className="head__note">친구가 공유한 만다라트예요</p>
        ) : (
          <nav className="tabs">
            <button type="button" aria-current={view === 'write'} onClick={() => setView('write')}>
              작성
            </button>
            <button type="button" aria-current={view === 'summary'} onClick={() => setView('summary')}>
              요약과 슬로건
            </button>
          </nav>
        )}
        <MusicButton />
      </header>

      <section className="part intro">
        <h1>
          <img className="intro__title" src={titleArt} alt="2027 만다라트" />
        </h1>
        <p className="intro__line">만다라트는 한 해 목표를 64개의 루틴으로 펼치는 발상법이에요.</p>
        <img className="intro__guide" src={guideArt} alt="1, 8, 64" />
        <p className="intro__label" style={{ '--x': 111.5 } as React.CSSProperties}>목표</p>
        <p className="intro__label" style={{ '--x': 274.5 } as React.CSSProperties}>세부목표</p>
        <p className="intro__label" style={{ '--x': 456.5 } as React.CSSProperties}>루틴</p>
      </section>

      <div className="part main">
        <Board data={data} readOnly={shared !== null} onChange={update} />
      </div>

      <section className="part side">
        <img className="side__rule" src={rulesTop} alt="" />
        {showSummary ? (
          <>
            <div className="side__summary">
              <p className="side__lead">
                <img src={redSheep} alt="" />
                {summary.length ? (
                  <span>
                    <em>{petName(goal)}</em>
                    {josa(petName(goal), '과', '와').slice(petName(goal).length)} 함께할 루틴 {filled}개
                  </span>
                ) : (
                  <span>아직 채운 칸이 없어요. 한 칸만 적어도 요약이 만들어져요.</span>
                )}
              </p>
              {summary.length > 0 && (
                <ul className={`areas${summary.length > 4 ? ' areas--two' : ''}`}>
                  {summary.map(({ area, first, more }, i) => (
                    <li key={i}>
                      <strong>{area}</strong>
                      <span>
                        {first}
                        {more > 0 && <small> 외&nbsp;{more}개</small>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <h2 className="side__slogan">
              {lead}
              <br />
              <em>{goal}</em>
              {end}
            </h2>
          </>
        ) : (
          <>
            <div
              className="side__sheep"
              role="img"
              aria-label="양 아홉 마리, 가운데 한 마리는 빨간 양"
              dangerouslySetInnerHTML={{ __html: sheepArt }}
            />
            {/* The story of the red sheep stays about 사랑, whatever goal is written on the board. */}
            <h2 className="side__title">
              <em>빨간 양</em>의 이름은 <em>{petName(LOVE)}</em>예요
            </h2>
            <p className="side__copy">
              사랑은 거창한 것이 아닌 나와 곁, 나아가 세상을 대하는 태도예요
              <br />
              27년은 양처럼 천천히, 그리고 꾸준히 사랑을 목표로 걸어가 보는 건 어떨까요?
            </p>
          </>
        )}
        <img className="side__rule side__rule--bottom" src={rulesBottom} alt="" />

        {shared ? (
          <button type="button" className="button" onClick={leaveShared}>
            나도 만들어 보기
          </button>
        ) : showSummary ? (
          <button type="button" className="button" onClick={() => setPopup({ kind: 'image' })}>
            이미지로 저장
          </button>
        ) : (
          <button type="button" className="button" onClick={() => setView('summary')}>
            확인 · 요약 보기
          </button>
        )}

        <div className="side__progress">
          <Progress filled={filled} />
          <div className="side__row">
            <span>
              {filled} / {TOTAL}
            </span>
            {shared ? (
              <button
                type="button"
                className="link"
                onClick={() => (filledCount(mine) ? setPopup({ kind: 'import' }) : importShared())}
              >
                이 내용 가져오기
              </button>
            ) : showSummary ? (
              <button type="button" className="link" onClick={copyLink}>
                공유 링크 복사
              </button>
            ) : (
              <button type="button" className="link" onClick={() => setPopup({ kind: 'clear' })}>
                전체 지우기
              </button>
            )}
          </div>
        </div>
      </section>

      {popup?.kind === 'clear' && (
        <Dialog label="전체 지우기" onClose={close}>
          <h2>모든 칸을 지울까요?</h2>
          <p>지운 내용은 되돌릴 수 없어요.</p>
          <div className="dialog__row">
            <button type="button" className="link" onClick={close}>
              그만두기
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setMine(emptyMandalart())
                close()
              }}
            >
              전체 지우기
            </button>
          </div>
        </Dialog>
      )}
      {popup?.kind === 'import' && (
        <Dialog label="이 내용 가져오기" onClose={close}>
          <h2>내 만다라트를 이 내용으로 바꿀까요?</h2>
          <p>작성하던 내용은 사라져요.</p>
          <div className="dialog__row">
            <button type="button" className="link" onClick={close}>
              그만두기
            </button>
            <button type="button" className="button" onClick={importShared}>
              바꾸기
            </button>
          </div>
        </Dialog>
      )}
      {popup?.kind === 'link' && (
        <Dialog label="공유 링크" onClose={close}>
          <h2>아래 링크를 복사해 주세요</h2>
          <input className="dialog__link" readOnly value={popup.url} onFocus={(e) => e.target.select()} aria-label="공유 링크" />
          <div className="dialog__row">
            <button type="button" className="button" onClick={close}>
              닫기
            </button>
          </div>
        </Dialog>
      )}
      {popup?.kind === 'image' && <SaveDialog data={data} onClose={close} />}
      <div className="toast" role="status">
        {toast && <span>{toast}</span>}
      </div>
    </main>
  )
}
