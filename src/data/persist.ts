/**
 * 永続ストレージを要求（ARC-20）。
 * iOS Safari PWA 等は未使用が続くと IndexedDB をエビクトし得るため、
 * 起動時に persist を要求してデータ消失リスクを下げる。
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!('storage' in navigator) || typeof navigator.storage?.persist !== 'function') {
    return false
  }
  if (navigator.storage.persisted && (await navigator.storage.persisted())) {
    return true
  }
  return navigator.storage.persist()
}
