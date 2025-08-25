import {
  ProtoObject,
  nameJoin,
  splitUrl,
  synthesizeFromExample
} from '../parseSchema'
import { Endpoint } from '../types/shared'

// ---------- Postman extraction ----------
export function extractPostmanEndpoints(root: ProtoObject): Endpoint[] {
  const items = root.item as ProtoObject[] | undefined
  if (!Array.isArray(items)) return []

  const endpoints: Endpoint[] = []

  const walk = (nodes: ProtoObject[], groupPrefix?: string) => {
    for (const node of nodes) {
      // Folder/group
      if (Array.isArray(node.item)) {
        walk(
          node.item as ProtoObject[],
          nameJoin(groupPrefix, String(node.name ?? ''))
        )
        continue
      }

      // Leaf request
      const request = node.request as ProtoObject | undefined
      if (!request) continue

      const method = String(request.method ?? 'GET').toUpperCase()
      const headers = headersFromPostman(
        request.header as ProtoObject[] | undefined
      )
      const { url, qs } = postmanUrl(
        request.url as ProtoObject | string | undefined
      )
      const bodyInfo = request.body as ProtoObject | undefined
      const { json, body } = postmanBody(bodyInfo)

      endpoints.push({
        name: nameJoin(groupPrefix, String(node.name ?? `${method} ${url}`)),
        method,
        url,
        headers,
        qs,
        json,
        body
      })
    }
  }

  walk(items)
  return endpoints
}
export function headersFromPostman(
  list?: ProtoObject[]
): Record<string, string> | undefined {
  if (!Array.isArray(list)) return undefined
  const out: Record<string, string> = {}
  for (const h of list) {
    const key = String(h.key ?? '')
    const value = String(h.value ?? '')
    if (key) out[key] = value
  }
  return Object.keys(out).length ? out : undefined
}
// ---------- Detectors ----------
export function isPostmanCollection(obj: ProtoObject): obj is ProtoObject {
  const info = obj?.info as ProtoObject | undefined
  const schema = info?.schema
  return (
    typeof schema === 'string' &&
    schema.includes('schema.getpostman.com/json/collection')
  )
}
export function postmanUrl(url: ProtoObject | string | undefined): {
  url: string
  qs?: Record<string, string | number | boolean>
} {
  if (typeof url === 'string') {
    return { url }
  }
  if (!url || typeof url !== 'object') {
    return { url: '/' }
  }
  const raw = url.raw
  if (typeof raw === 'string' && raw.length) {
    const { base, path, qs } = splitUrl(raw)
    if (base) {
      // Use full absolute URL (Artillery supports absolute request URLs)
      return { url: raw, qs }
    }
    return { url: path || '/', qs }
  }

  const host = Array.isArray(url.host)
    ? url.host.join('.')
    : String(url.host ?? '')
  const path = Array.isArray(url.path)
    ? '/' + url.path.join('/')
    : String(url.path ?? '/')
  const queryArray = Array.isArray(url.query)
    ? (url.query as ProtoObject[])
    : []
  const qs: Record<string, string | number | boolean> = {}
  for (const q of queryArray) {
    const key = String(q.key ?? '')
    const value = q.value as string | number | boolean | undefined
    if (key && value !== undefined) qs[key] = value
  }
  const final = host ? `https://${host}${path}` : path || '/'
  return { url: final, qs: Object.keys(qs).length ? qs : undefined }
}
export function postmanBody(body: ProtoObject | undefined): {
  json?: unknown
  body?: string
} {
  if (!body) return {}
  const mode = String(body.mode ?? '')
  if (mode === 'raw' && typeof body.raw === 'string') {
    // Try to parse JSON if present; if not, pass raw as string body
    try {
      const parsed = JSON.parse(body.raw)
      const synthesized = synthesizeFromExample(parsed)
      return { json: synthesized }
    } catch {
      return { body: String(body.raw) }
    }
  }
  if (mode === 'urlencoded' || mode === 'formdata') {
    // Build as x-www-form-urlencoded or multipart form; Artillery uses 'form'
    const items: ProtoObject[] = Array.isArray(body[mode])
      ? (body[mode] as ProtoObject[])
      : []
    const form: Record<string, string> = {}
    for (const it of items) {
      const key = String(it.key ?? '')
      const value = String(it.value ?? '')
      if (key) form[key] = value
    }
    // Artillery expects 'form' for urlencoded
    return { json: undefined, body: JSON.stringify(form) }
  }
  return {}
}
