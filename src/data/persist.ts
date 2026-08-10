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

/**
 * 永続ストレージが確保済みかを返す（設定画面の状態表示用。ARC-20 / ARC-27）。
 * API 非対応の環境では null（不明）。
 */
export async function isStoragePersisted(): Promise<boolean | null> {
  if (!('storage' in navigator) || typeof navigator.storage?.persisted !== 'function') {
    return null
  }
  try {
    return await navigator.storage.persisted()
  } catch {
    return null
  }
}

/** 使用量と割当量（バイト）。どちらかが不明な環境では null。 */
export interface StorageUsage {
  usage: number
  quota: number
}

/**
 * ストレージの使用量を照会する（設定画面の表示用。ARC-27）。
 * ローカル保存の失敗はサーバと違って誰にも気づかれないため、使用量を
 * ユーザーとサポートから見える状態にしておく。API 非対応・照会失敗では null。
 * 値はブラウザが丸めた概算で、localStorage を含むかは実装依存。
 */
export async function storageUsage(): Promise<StorageUsage | null> {
  if (!('storage' in navigator) || typeof navigator.storage?.estimate !== 'function') {
    return null
  }
  try {
    const { usage, quota } = await navigator.storage.estimate()
    if (typeof usage !== 'number' || typeof quota !== 'number') return null
    return { usage, quota }
  } catch {
    return null
  }
}
