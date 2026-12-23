import { describe, expect, it } from 'vitest'
import { AREA_WORDS, NEXT_STEPS, TOPIC_WORDS } from './keywords'
import { wrapText } from './layout'
import { MAX_ACTION, emptyMandalart, filledCount, getCell, goalName, nextEmpty, normalize, setCell } from './model'
import { decode, encode, readFromHash, shareUrl } from './share'
import { clearOldAreas } from './storage'
import { suggest } from './suggest'
import { josa, petName, slogan, summarize } from './summary'

const at = (block: number, cell: number) => ({ block, cell })
const AREAS = ['일', '건강', '사람', '식탁', '배움', '나 자신', '돈', '나눔']
const named = () => ({ ...emptyMandalart(), subGoals: [...AREAS] })

describe('model', () => {
  it('starts with 사랑 alone, which can be changed', () => {
    const m = emptyMandalart()
    expect(m.subGoals).toEqual(Array(8).fill(''))
    expect(getCell(m, at(4, 4))).toBe('사랑')
    expect(getCell(setCell(m, at(4, 4), '행복'), at(4, 4))).toBe('행복')
    expect(goalName(setCell(m, at(4, 4), ' '))).toBe('사랑')
    expect(normalize({ subGoals: [] }).goal).toBe('사랑')
  })

  it('keeps an area and its outer block center in sync', () => {
    let m = setCell(emptyMandalart(), at(4, 0), '여행')
    expect(getCell(m, at(0, 4))).toBe('여행')
    m = setCell(m, at(8, 4), '독서')
    expect(getCell(m, at(4, 8))).toBe('독서')
  })

  it('stores routines per block and counts them', () => {
    const m = setCell(emptyMandalart(), at(5, 2), '러닝')
    expect(m.actions[4][2]).toBe('러닝')
    expect(filledCount(m)).toBe(1)
    expect(filledCount(setCell(m, at(5, 3), '  '))).toBe(1)
  })

  it('finds the next empty routine, skipping the center and wrapping', () => {
    let m = setCell(emptyMandalart(), at(0, 5), '있음')
    expect(nextEmpty(m, at(0, 3))).toEqual(at(0, 6))
    expect(nextEmpty(m, at(0, 8))).toEqual(at(0, 0))
    for (let c = 0; c < 9; c++) if (c !== 4) m = setCell(m, at(0, c), 'x')
    expect(nextEmpty(m, at(0, 0))).toBeNull()
  })

  it('moves on to the next empty area name', () => {
    const m = setCell(emptyMandalart(), at(4, 1), '건강')
    expect(nextEmpty(m, at(4, 0))).toEqual(at(4, 2))
    expect(nextEmpty(named(), at(4, 0))).toBeNull()
    expect(nextEmpty(m, at(4, 4))).toBeNull()
  })

  it('drops the old starting areas only from a board nobody wrote on', () => {
    expect(clearOldAreas(named())).toEqual(emptyMandalart())
    const used = setCell(named(), at(0, 0), '야근 줄이기')
    expect(clearOldAreas(used)).toBe(used)
    const renamed = setCell(named(), at(4, 0), '여행')
    expect(clearOldAreas(renamed)).toBe(renamed)
  })

  it('normalizes broken data', () => {
    expect(normalize(null)).toEqual(emptyMandalart())
    const m = normalize({ subGoals: [1], actions: [['a'.repeat(99), 3]] })
    expect(m.subGoals[0]).toBe('')
    expect(m.actions[0][0]).toHaveLength(MAX_ACTION)
    expect(m.actions[0][1]).toBe('')
  })
})

describe('share', () => {
  it('round-trips through a link', () => {
    const m = setCell(setCell(emptyMandalart(), at(0, 0), '야근 줄이기'), at(4, 4), '행복')
    expect(decode(encode(m))).toEqual(m)
    const url = shareUrl(m, 'https://example.com/a?b=1')
    expect(url.startsWith('https://example.com/a?b=1#m=')).toBe(true)
    expect(readFromHash(new URL(url).hash)).toEqual(m)
  })

  it('rejects garbage', () => {
    expect(decode('not-valid')).toBeNull()
    expect(readFromHash('#other')).toBeNull()
  })
})

describe('suggest', () => {
  it('offers area words for an empty cell, without words already used in the block', () => {
    const m = named()
    expect(suggest(m, at(3, 8)).slice(0, 3)).toEqual(['도시락 주 3회 싸기', '홈 베이킹 쿠키 굽기', '손님 초대 코스 요리'])
    expect(suggest(setCell(m, at(3, 0), '도시락 주 3회 싸기'), at(3, 8))[0]).toBe('홈 베이킹 쿠키 굽기')
  })

  it('follows a renamed area and typed topics', () => {
    const m = setCell(emptyMandalart(), at(4, 0), '여행')
    expect(suggest(m, at(0, 0))).toEqual(TOPIC_WORDS['여행'])
    expect(suggest(setCell(m, at(1, 0), '캠핑 가기'), at(1, 0))).toEqual(TOPIC_WORDS['캠핑'])
    expect(suggest(setCell(m, at(1, 0), '일기 쓰기'), at(1, 0))).toEqual([])
  })

  it('offers names for the goal and the areas', () => {
    expect(suggest(emptyMandalart(), at(4, 4))[0]).toBe('행복')
    expect(suggest(setCell(emptyMandalart(), at(4, 4), ''), at(4, 4))[0]).toBe('사랑')
    expect(suggest(emptyMandalart(), at(4, 0)).slice(0, 8)).toEqual(AREAS)
    expect(suggest(setCell(emptyMandalart(), at(4, 1), '건강'), at(4, 0))).not.toContain('건강')
  })

  it('only holds words that fit in a cell', () => {
    for (const map of [AREA_WORDS, TOPIC_WORDS, NEXT_STEPS])
      for (const w of Object.values(map).flat()) expect(w.length, w).toBeLessThanOrEqual(MAX_ACTION)
    expect(Object.keys(AREA_WORDS)).toEqual(AREAS)
  })
})

describe('summary', () => {
  it('picks particles by the final consonant', () => {
    expect(josa('수면', '을', '를')).toBe('수면을')
    expect(josa('쓰기', '을', '를')).toBe('쓰기를')
  })

  it('writes the goal into the slogan', () => {
    const m = setCell(emptyMandalart(), at(4, 4), '용기')
    expect(slogan(m)).toEqual(['27년은 양처럼 천천히, 그리고 꾸준히', '용기', '에 다가가기'])
  })

  it('calls the goal by a pet name', () => {
    expect(petName('사랑')).toBe('사랑이')
    expect(petName('용기')).toBe('용기')
  })

  it('lists only the areas that have a routine', () => {
    let m = setCell(named(), at(4, 8), '')
    expect(summarize(m)).toEqual([])
    m = setCell(m, at(0, 2), '야근 줄이기')
    m = setCell(m, at(0, 5), '포트폴리오 정리')
    m = setCell(m, at(3, 0), ' 냉장고 파먹기 ')
    m = setCell(m, at(8, 0), '헌혈하기')
    expect(summarize(m)).toEqual([
      { area: '일', first: '야근 줄이기', more: 1 },
      { area: '식탁', first: '냉장고 파먹기', more: 0 },
      { area: '영역 8', first: '헌혈하기', more: 0 },
    ])
  })
})

describe('wrapText', () => {
  const width = (s: string) => s.length
  it('breaks at spaces first and splits only long words', () => {
    expect(wrapText('제철 식재료로 한 상', 5, width)).toEqual(['제철', '식재료로', '한 상'])
    expect(wrapText('가나다라마바사', 5, width)).toEqual(['가나다라마', '바사'])
  })
})
