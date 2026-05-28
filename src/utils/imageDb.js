const DB_NAME = 'YishijieImageDB'
const DB_VERSION = 1
const STORES = {
  BLOBS: 'imageBlobs'
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onerror = (event) => {
      console.error('[ImageDB] 打开数据库失败:', event.target.error)
      reject(event.target.error)
    }
    request.onsuccess = (event) => {
      resolve(event.target.result)
    }
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains(STORES.BLOBS)) {
        db.createObjectStore(STORES.BLOBS, { keyPath: 'key' })
      }
    }
  })
}

export const imageDb = {
  async saveBlob(key, blob, mimeType, size) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.BLOBS], 'readwrite')
      const store = transaction.objectStore(STORES.BLOBS)
      const data = {
        key,
        blob,
        mimeType: mimeType || 'image/png',
        size: size || blob.size,
        createdAt: Date.now()
      }
      const request = store.put(data)
      request.onsuccess = () => resolve(key)
      request.onerror = () => reject(request.error)
    })
  },

  async getBlob(key) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.BLOBS], 'readonly')
      const store = transaction.objectStore(STORES.BLOBS)
      const request = store.get(key)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  async deleteBlob(key) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.BLOBS], 'readwrite')
      const store = transaction.objectStore(STORES.BLOBS)
      const request = store.delete(key)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  async getAllBlobs() {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.BLOBS], 'readonly')
      const store = transaction.objectStore(STORES.BLOBS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  async clearAll() {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.BLOBS], 'readwrite')
      const store = transaction.objectStore(STORES.BLOBS)
      const request = store.clear()
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  }
}
