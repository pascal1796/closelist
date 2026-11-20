import type { Checklist } from '../domain/checklist'

const databaseName = 'closelist'
const databaseVersion = 1
const storeName = 'checklists'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion)
    let blocked = false

    request.onupgradeneeded = (event) => {
      if (event.oldVersion < 1) {
        const store = request.result.createObjectStore(storeName, { keyPath: 'id' })
        store.createIndex('clientPeriod', ['clientAlias', 'period'], { unique: true })
      }
    }
    request.onblocked = () => {
      blocked = true
      reject(new Error('Close other CloseList tabs, then try again.'))
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => database.close()
      if (blocked) database.close()
      else resolve(database)
    }
  })
}

export async function loadChecklists(): Promise<Checklist[]> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(storeName).objectStore(storeName).getAll()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    database.close()
  }
}

export async function saveChecklist(checklist: Checklist): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite')
      const request = transaction.objectStore(storeName).add(checklist)
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error ?? request.error)
    })
  } finally {
    database.close()
  }
}

export async function findChecklist(clientAlias: string, period: string): Promise<Checklist | undefined> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const index = database.transaction(storeName).objectStore(storeName).index('clientPeriod')
      const request = index.get([clientAlias, period])
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    database.close()
  }
}

export async function replaceChecklists(checklists: Checklist[]): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite')
      const store = transaction.objectStore(storeName)
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
      try {
        store.clear()
        for (const checklist of checklists) store.add(checklist)
      } catch (error) {
        transaction.abort()
        reject(error)
      }
    })
  } finally {
    database.close()
  }
}

export async function setItemReceived(
  checklistId: string,
  itemId: string,
  received: boolean,
): Promise<Checklist> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.get(checklistId)
      let updated: Checklist
      let missingItem: Error | undefined

      request.onsuccess = () => {
        const checklist: Checklist | undefined = request.result
        const item = checklist?.items.find((item) => item.id === itemId)
        if (!checklist || !item) {
          missingItem = new Error('Item not found in this checklist.')
          transaction.abort()
          return
        }

        const receivedAt = received ? (item.receivedAt ?? new Date().toISOString()) : null
        updated = {
          ...checklist,
          items: checklist.items.map((item) => item.id === itemId ? { ...item, receivedAt } : item),
        }
        store.put(updated)
      }

      transaction.oncomplete = () => resolve(updated)
      transaction.onabort = () => reject(missingItem ?? transaction.error)
    })
  } finally {
    database.close()
  }
}
