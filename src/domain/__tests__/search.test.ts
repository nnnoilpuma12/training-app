import { describe, expect, it } from 'vitest'
import { matchesQuery, normalizeKana } from '../search'

const bench = { name: 'ベンチプレス', reading: 'ベンチプレス' }
const kensui = { name: '懸垂', reading: 'けんすい' }

describe('normalizeKana', () => {
  it('カタカナをひらがなへ寄せる', () => {
    expect(normalizeKana('ベンチ')).toBe('べんち')
  })
  it('長音符はそのまま', () => {
    expect(normalizeKana('ラットプルダウン')).toBe('らっとぷるだうん')
    expect(normalizeKana('カール')).toContain('ー')
  })
  it('英字は小文字化', () => {
    expect(normalizeKana('ABC')).toBe('abc')
  })
})

describe('matchesQuery', () => {
  it('ひらがな入力途中でカタカナ種目にヒットする', () => {
    expect(matchesQuery(bench, 'べんち')).toBe(true)
    expect(matchesQuery(bench, 'べ')).toBe(true)
  })
  it('カタカナ入力でもヒットする', () => {
    expect(matchesQuery(bench, 'ベンチ')).toBe(true)
  })
  it('漢字名は reading（読み）で引ける', () => {
    expect(matchesQuery(kensui, 'けん')).toBe(true)
  })
  it('空クエリは全件マッチ', () => {
    expect(matchesQuery(bench, '')).toBe(true)
    expect(matchesQuery(bench, '   ')).toBe(true)
  })
  it('無関係な語はヒットしない', () => {
    expect(matchesQuery(bench, 'スクワット')).toBe(false)
  })
})
