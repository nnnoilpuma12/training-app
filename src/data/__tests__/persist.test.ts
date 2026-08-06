// 永続ストレージ要求まわりの検証（ARC-20）。
// IndexedDB のエビクション（ブラウザ都合の勝手な削除）を防ぐ最初の一手で、
// ここが黙って false を返すようになるとデータ消失リスクが上がるが、
// 実機でしか症状が出ないため気づけない。分岐を全部押さえておく。
//
// navigator.storage は環境によって有無・実装がまちまちなので、
// テストごとに navigator ごとスタブへ差し替える（node 環境のままで完結する）。
import { describe, it, expect, afterEach, vi } from 'vitest'
import { requestPersistentStorage, isStoragePersisted } from '../persist'

/** navigator.storage の最小スタブ形。未対応環境を作れるよう各メソッドは省略可。 */
interface StorageStub {
  persist?: () => Promise<boolean>
  persisted?: () => Promise<boolean>
}

/** navigator ごと差し替える。storage を渡さなければ「API 非対応」環境になる。 */
function stubNavigator(storage?: StorageStub): void {
  vi.stubGlobal('navigator', storage ? { storage } : {})
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('requestPersistentStorage (ARC-20)', () => {
  it('Storage API 非対応の環境では要求せず false', async () => {
    stubNavigator()
    await expect(requestPersistentStorage()).resolves.toBe(false)
  })

  it('storage はあるが persist が無い環境でも落ちずに false', async () => {
    stubNavigator({ persisted: () => Promise.resolve(false) })
    await expect(requestPersistentStorage()).resolves.toBe(false)
  })

  it('既に永続化済みなら persist を呼ばずに true（再要求でプロンプトを出さない）', async () => {
    const persist = vi.fn(() => Promise.resolve(true))
    stubNavigator({ persist, persisted: () => Promise.resolve(true) })

    await expect(requestPersistentStorage()).resolves.toBe(true)
    expect(persist).not.toHaveBeenCalled()
  })

  it('未永続なら persist を要求し、許可されれば true', async () => {
    const persist = vi.fn(() => Promise.resolve(true))
    stubNavigator({ persist, persisted: () => Promise.resolve(false) })

    await expect(requestPersistentStorage()).resolves.toBe(true)
    expect(persist).toHaveBeenCalledOnce()
  })

  it('persist が拒否されたら false（呼び出し側が状態表示を出し分けられる）', async () => {
    stubNavigator({
      persist: () => Promise.resolve(false),
      persisted: () => Promise.resolve(false),
    })
    await expect(requestPersistentStorage()).resolves.toBe(false)
  })

  it('persisted 未実装（persist だけある）環境では persist の結果を返す', async () => {
    const persist = vi.fn(() => Promise.resolve(true))
    stubNavigator({ persist })

    await expect(requestPersistentStorage()).resolves.toBe(true)
    expect(persist).toHaveBeenCalledOnce()
  })
})

describe('isStoragePersisted (ARC-20 / ARC-27)', () => {
  it('Storage API 非対応なら null（不明。false と区別する）', async () => {
    stubNavigator()
    await expect(isStoragePersisted()).resolves.toBeNull()
  })

  it('persisted 未実装なら null', async () => {
    stubNavigator({ persist: () => Promise.resolve(true) })
    await expect(isStoragePersisted()).resolves.toBeNull()
  })

  it('永続化済みなら true', async () => {
    stubNavigator({ persisted: () => Promise.resolve(true) })
    await expect(isStoragePersisted()).resolves.toBe(true)
  })

  it('未永続なら false', async () => {
    stubNavigator({ persisted: () => Promise.resolve(false) })
    await expect(isStoragePersisted()).resolves.toBe(false)
  })

  it('persisted が例外を投げても落とさず null（設定画面の表示のためだけの情報）', async () => {
    stubNavigator({ persisted: () => Promise.reject(new Error('SecurityError')) })
    await expect(isStoragePersisted()).resolves.toBeNull()
  })
})
