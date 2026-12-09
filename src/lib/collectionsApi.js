import { databaseRequest } from './databaseApi.js'

export async function collectionRequest(userId, method = 'GET', item) {
  const path = '/collections' + (item?.id && method !== 'POST' ? '/' + encodeURIComponent(item.id) : '')
  return databaseRequest(path, method, method === 'POST' || method === 'PUT' ? item : undefined)
}
