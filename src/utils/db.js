const DB_NAME = 'YishijieDB'
const DB_VERSION = 13
const STORES = {
  SAVES: 'saves',
  GLOBAL: 'global',
  IMAGES: 'images',
  TALENT_PACKS: 'talentPacks',
  RACE_PACKS: 'racePacks',
  MAP_PACKS: 'mapPacks',
  ERA_PACKS: 'eraPacks',
  WORLD_INFO_PACKS: 'worldInfoPacks',
  PRESET_PACKS: 'presetPacks',
  DLC_PACKS: 'dlcPacks',
  SCENARIOS: 'scenarios'
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = (event) => {
      console.error('[DB] 打开数据库失败:', event.target.error)
      reject(event.target.error)
    }

    request.onsuccess = (event) => {
      resolve(event.target.result)
    }

    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains(STORES.SAVES)) {
        db.createObjectStore(STORES.SAVES, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.GLOBAL)) {
        db.createObjectStore(STORES.GLOBAL, { keyPath: 'key' })
      }
      if (!db.objectStoreNames.contains(STORES.IMAGES)) {
        db.createObjectStore(STORES.IMAGES, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.TALENT_PACKS)) {
        db.createObjectStore(STORES.TALENT_PACKS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.RACE_PACKS)) {
        db.createObjectStore(STORES.RACE_PACKS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.MAP_PACKS)) {
        db.createObjectStore(STORES.MAP_PACKS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.ERA_PACKS)) {
        db.createObjectStore(STORES.ERA_PACKS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.WORLD_INFO_PACKS)) {
        db.createObjectStore(STORES.WORLD_INFO_PACKS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.PRESET_PACKS)) {
        db.createObjectStore(STORES.PRESET_PACKS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.DLC_PACKS)) {
        db.createObjectStore(STORES.DLC_PACKS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORES.SCENARIOS)) {
        db.createObjectStore(STORES.SCENARIOS, { keyPath: 'id' })
      }
    }
  })
}

export const db = {
  async getSave(id) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.SAVES], 'readonly')
      const store = transaction.objectStore(STORES.SAVES)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  },

  async getAllSaves() {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.SAVES], 'readonly')
      const store = transaction.objectStore(STORES.SAVES)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  },

  async putSave(saveData) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.SAVES], 'readwrite')
      const store = transaction.objectStore(STORES.SAVES)
      const request = store.put(saveData)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  },

  async deleteSave(id) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.SAVES], 'readwrite')
      const store = transaction.objectStore(STORES.SAVES)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  async getGlobal(key) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.GLOBAL], 'readonly')
      const store = transaction.objectStore(STORES.GLOBAL)
      const request = store.get(key)
      request.onsuccess = () => resolve(request.result ? request.result.value : null)
      request.onerror = () => reject(request.error)
    })
  },

  async putGlobal(key, value) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.GLOBAL], 'readwrite')
      const store = transaction.objectStore(STORES.GLOBAL)
      const request = store.put({ key, value })
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  },
  
  async clearAll() {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORES.SAVES, STORES.GLOBAL, STORES.IMAGES, STORES.TALENT_PACKS, STORES.RACE_PACKS, STORES.MAP_PACKS, STORES.ERA_PACKS, STORES.WORLD_INFO_PACKS, STORES.PRESET_PACKS, STORES.DLC_PACKS, STORES.SCENARIOS], 'readwrite')
      transaction.objectStore(STORES.SAVES).clear()
      transaction.objectStore(STORES.GLOBAL).clear()
      transaction.objectStore(STORES.IMAGES).clear()
      transaction.objectStore(STORES.TALENT_PACKS).clear()
      transaction.objectStore(STORES.RACE_PACKS).clear()
      transaction.objectStore(STORES.MAP_PACKS).clear()
      transaction.objectStore(STORES.ERA_PACKS).clear()
      transaction.objectStore(STORES.WORLD_INFO_PACKS).clear()
      transaction.objectStore(STORES.PRESET_PACKS).clear()
      transaction.objectStore(STORES.DLC_PACKS).clear()
      transaction.objectStore(STORES.SCENARIOS).clear()
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
  },

  // ===== 图片存储相关方法 =====
  
  /**
   * 保存图片到IndexedDB
   * @param {string} id - 图片唯一标识
   * @param {Blob|string} imageData - 图片数据（Blob或base64字符串）
   * @param {string} type - 图片类型（如 'portrait', 'avatar'）
   * @returns {Promise<string>} - 返回图片ID
   */
  async saveImage(id, imageData, type = 'portrait') {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.IMAGES], 'readwrite')
      const store = transaction.objectStore(STORES.IMAGES)
      const data = {
        id,
        type,
        data: imageData,
        timestamp: Date.now()
      }
      const request = store.put(data)
      request.onsuccess = () => resolve(id)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取图片
   * @param {string} id - 图片ID
   * @returns {Promise<Object|null>} - 图片数据对象
   */
  async getImage(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.IMAGES], 'readonly')
      const store = transaction.objectStore(STORES.IMAGES)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 删除图片
   * @param {string} id - 图片ID
   */
  async deleteImage(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.IMAGES], 'readwrite')
      const store = transaction.objectStore(STORES.IMAGES)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取所有指定类型的图片
   * @param {string} type - 图片类型
   * @returns {Promise<Array>}
   */
  async getImagesByType(type) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.IMAGES], 'readonly')
      const store = transaction.objectStore(STORES.IMAGES)
      const request = store.getAll()
      request.onsuccess = () => {
        const results = request.result.filter(img => img.type === type)
        resolve(results)
      }
      request.onerror = () => reject(request.error)
    })
  },

  // ===== 天赋包存储相关方法 =====

  /**
   * 保存天赋包
   * @param {Object} pack - 天赋包数据
   * @returns {Promise<string>} - 返回天赋包ID
   */
  async saveTalentPack(pack) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.TALENT_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.TALENT_PACKS)
      const request = store.put(pack)
      request.onsuccess = () => resolve(pack.id)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取天赋包
   * @param {string} id - 天赋包ID
   * @returns {Promise<Object|null>}
   */
  async getTalentPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.TALENT_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.TALENT_PACKS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取所有天赋包
   * @returns {Promise<Array>}
   */
  async getAllTalentPacks() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.TALENT_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.TALENT_PACKS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 删除天赋包
   * @param {string} id - 天赋包ID
   */
  async deleteTalentPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.TALENT_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.TALENT_PACKS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  // ===== 种族包存储相关方法 =====

  /**
   * 保存种族包
   * @param {Object} pack - 种族包数据
   * @returns {Promise<string>} - 返回种族包ID
   */
  async saveRacePack(pack) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.RACE_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.RACE_PACKS)
      const request = store.put(pack)
      request.onsuccess = () => resolve(pack.id)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取种族包
   * @param {string} id - 种族包ID
   * @returns {Promise<Object|null>}
   */
  async getRacePack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.RACE_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.RACE_PACKS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取所有种族包
   * @returns {Promise<Array>}
   */
  async getAllRacePacks() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.RACE_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.RACE_PACKS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 删除种族包
   * @param {string} id - 种族包ID
   */
  async deleteRacePack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.RACE_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.RACE_PACKS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  // ===== 地图包存储相关方法 =====

  /**
   * 保存地图包
   * @param {Object} pack - 地图包数据
   * @returns {Promise<string>} - 返回地图包ID
   */
  async saveMapPack(pack) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.MAP_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.MAP_PACKS)
      const request = store.put(pack)
      request.onsuccess = () => resolve(pack.id)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取地图包
   * @param {string} id - 地图包ID
   * @returns {Promise<Object|null>}
   */
  async getMapPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.MAP_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.MAP_PACKS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取所有地图包
   * @returns {Promise<Array>}
   */
  async getAllMapPacks() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.MAP_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.MAP_PACKS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 删除地图包
   * @param {string} id - 地图包ID
   */
  async deleteMapPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.MAP_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.MAP_PACKS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  // ===== 时代表存储相关方法 =====

  /**
   * 保存时代表
   * @param {Object} pack - 时代表数据
   * @returns {Promise<string>} - 返回时代表ID
   */
  async saveEraPack(pack) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.ERA_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.ERA_PACKS)
      const request = store.put(pack)
      request.onsuccess = () => resolve(pack.id)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取时代表
   * @param {string} id - 时代表ID
   * @returns {Promise<Object|null>}
   */
  async getEraPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.ERA_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.ERA_PACKS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取所有时代表
   * @returns {Promise<Array>}
   */
  async getAllEraPacks() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.ERA_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.ERA_PACKS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 删除时代表
   * @param {string} id - 时代表ID
   */
  async deleteEraPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.ERA_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.ERA_PACKS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  // ===== 世界书包存储相关方法 =====

  /**
   * 保存世界书包
   * @param {Object} pack - 世界书包数据
   * @returns {Promise<string>} - 返回世界书包ID
   */
  async saveWorldInfoPack(pack) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.WORLD_INFO_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.WORLD_INFO_PACKS)
      const request = store.put(pack)
      request.onsuccess = () => resolve(pack.id)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取世界书包
   * @param {string} id - 世界书包ID
   * @returns {Promise<Object|null>}
   */
  async getWorldInfoPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.WORLD_INFO_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.WORLD_INFO_PACKS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取所有世界书包
   * @returns {Promise<Array>}
   */
  async getAllWorldInfoPacks() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.WORLD_INFO_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.WORLD_INFO_PACKS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 删除世界书包
   * @param {string} id - 世界书包ID
   */
  async deleteWorldInfoPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.WORLD_INFO_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.WORLD_INFO_PACKS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  // ===== 预设包存储相关方法 =====

  /**
   * 保存预设包
   * @param {Object} pack - 预设包数据
   * @returns {Promise<string>} - 返回预设包ID
   */
  async savePresetPack(pack) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.PRESET_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.PRESET_PACKS)
      const request = store.put(pack)
      request.onsuccess = () => resolve(pack.id)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取预设包
   * @param {string} id - 预设包ID
   * @returns {Promise<Object|null>}
   */
  async getPresetPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.PRESET_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.PRESET_PACKS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 获取所有预设包
   * @returns {Promise<Array>}
   */
  async getAllPresetPacks() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.PRESET_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.PRESET_PACKS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  /**
   * 删除预设包
   * @param {string} id - 预设包ID
   */
  async deletePresetPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.PRESET_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.PRESET_PACKS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  // ===== DLC 包存储相关方法 =====
  async saveDlcPack(pack) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.DLC_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.DLC_PACKS)
      const request = store.put(pack)
      request.onsuccess = () => resolve(pack.id)
      request.onerror = () => reject(request.error)
    })
  },

  async getDlcPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.DLC_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.DLC_PACKS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  async getAllDlcPacks() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.DLC_PACKS], 'readonly')
      const store = transaction.objectStore(STORES.DLC_PACKS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  async deleteDlcPack(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.DLC_PACKS], 'readwrite')
      const store = transaction.objectStore(STORES.DLC_PACKS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  },

  // ===== 剧本包存储相关方法 =====
  async saveScenario(scenario) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.SCENARIOS], 'readwrite')
      const store = transaction.objectStore(STORES.SCENARIOS)
      const request = store.put(scenario)
      request.onsuccess = () => resolve(scenario.id)
      request.onerror = () => reject(request.error)
    })
  },

  async getScenario(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.SCENARIOS], 'readonly')
      const store = transaction.objectStore(STORES.SCENARIOS)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  },

  async getAllScenarios() {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.SCENARIOS], 'readonly')
      const store = transaction.objectStore(STORES.SCENARIOS)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  },

  async deleteScenario(id) {
    const database = await openDB()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([STORES.SCENARIOS], 'readwrite')
      const store = transaction.objectStore(STORES.SCENARIOS)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  }
}
