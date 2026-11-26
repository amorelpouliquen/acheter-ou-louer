import { normalizeStoredInputs } from './inputs.js'

const DB_NAME = 'simulateur-achat-db'
const V2_STORE = 'scenarios-v2'
const FALLBACK_KEY = 'simulateur-achat-scenarios-v2'
const LEGACY_KEY = 'simulateur-achat-scenarios'

function listFromStorage(key) {
  const value = JSON.parse(window.localStorage.getItem(key))
  return Array.isArray(value) ? value : []
}

function normalizeEntry(entry, legacy = false) {
  if (!entry || typeof entry.id !== 'string' || !entry.inputs || typeof entry.inputs !== 'object') return null
  return {
    id: entry.id,
    name: typeof entry.name === 'string' ? entry.name.slice(0, 80) : 'Simulation',
    createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : '',
    inputs: normalizeStoredInputs(entry.inputs, legacy),
    migrated: legacy || entry.migrated === true,
  }
}

function oldLocalRecords() {
  try {
    return listFromStorage(LEGACY_KEY)
  } catch {
    return []
  }
}

function populateStore(store, entries) {
  entries.map((entry) => normalizeEntry(entry, true)).filter(Boolean).forEach((entry) => store.put(entry))
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 2)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(new Error('Fermez l’ancien onglet du simulateur.'))
    }
    request.onupgradeneeded = () => {
      const db = request.result
      const store = db.createObjectStore(V2_STORE, { keyPath: 'id' })
      if (db.objectStoreNames.contains('app-state')) {
        const oldRequest = request.transaction.objectStore('app-state').get('saved-scenarios')
        oldRequest.onsuccess = () => {
          const oldEntries = oldRequest.result?.value
          populateStore(store, Array.isArray(oldEntries) ? oldEntries : oldLocalRecords())
        }
      } else {
        populateStore(store, oldLocalRecords())
      }
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      if (blocked) db.close()
      else resolve(db)
    }
  })
}

function transact(db, mode, action) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(V2_STORE, mode)
    const request = action(transaction.objectStore(V2_STORE))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error ?? new Error('Écriture interrompue.'))
  })
}

function sortEntries(entries) {
  return entries.map((entry) => normalizeEntry(entry)).filter(Boolean)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

function localV2Records() {
  if (window.localStorage.getItem(FALLBACK_KEY) !== null) return listFromStorage(FALLBACK_KEY)
  return oldLocalRecords().map((entry) => normalizeEntry(entry, true)).filter(Boolean)
}

export async function createScenarioStore() {
  let db
  try {
    db = await openDatabase()
  } catch {
    return {
      list: async () => sortEntries(localV2Records()),
      put: async (entry) => {
        const records = localV2Records().filter((record) => record.id !== entry.id)
        window.localStorage.setItem(FALLBACK_KEY, JSON.stringify([entry, ...records]))
      },
      remove: async (id) => window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(localV2Records().filter((entry) => entry.id !== id))),
      close: () => {},
    }
  }

  return {
    list: async () => sortEntries(await transact(db, 'readonly', (store) => store.getAll())),
    put: (entry) => transact(db, 'readwrite', (store) => store.put(entry)),
    remove: (id) => transact(db, 'readwrite', (store) => store.delete(id)),
    close: () => db.close(),
  }
}
