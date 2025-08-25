import fs from 'fs'
import {
  randBoolean,
  randNumber,
  randWord,
  randText,
  randUuid,
  randUrl,
  randEmail,
  randUserName,
  randPhoneNumber,
  randPassword,
  randCity,
  randStreetAddress,
  randZipCode,
  randPastDate
} from '@ngneat/falso'
import {
  extractPostmanEndpoints,
  isPostmanCollection
} from './utils/postmanUtils'
import { isNonEmptyObject, isNonEmptyArray } from './utils/checks'
import { ArtilleryRequest, Endpoint, ArtilleryScript } from './types/shared'
export type ProtoObject = Record<string, unknown>


export async function parseSchema(schema: unknown): Promise<string> {
  const root = await loadSchema(schema)

  const endpoints: Endpoint[] = isPostmanCollection(root)
    ? extractPostmanEndpoints(root)
    : isOpenAPI(root)
      ? extractOpenApiEndpoints(root)
      : []

  // Build an Artillery config with a single scenario that walks all endpoints.
  const artillery: ArtilleryScript = {
    config: {
      target: defaultTarget(root),
      phases: [{ duration: 60, arrivalRate: 1 }]
    },
    scenarios: [
      {
        name: 'Auto-generated scenario',
        flow: endpoints.map(toArtilleryStep) as ProtoObject[]
      }
    ]
  }

  return JSON.stringify(artillery, null, 2)
}

// ---------- Loaders ----------

async function loadSchema(schema: unknown): Promise<ProtoObject> {
  if (typeof schema === 'string') {
    const text = fs.readFileSync(schema, 'utf-8')
    return JSON.parse(text) as ProtoObject
  }
  if (typeof schema === 'object' && schema !== null) {
    return schema as ProtoObject
  }
  throw new Error(
    'Unsupported schema input. Provide a JSON object or a file path.'
  )
}

function isOpenAPI(obj: ProtoObject): obj is ProtoObject {
  return (
    typeof (obj as ProtoObject).openapi === 'string' ||
    typeof (obj as ProtoObject).swagger === 'string'
  )
}

// ---------- OpenAPI extraction ----------

function extractOpenApiEndpoints(root: ProtoObject): Endpoint[] {
  const servers = (root.servers as ProtoObject[] | undefined) ?? []
  const base =
    typeof servers[0]?.url === 'string'
      ? (servers[0]?.url as string)
      : undefined
  const components = (root.components as ProtoObject | undefined) ?? {}
  const paths = root.paths as ProtoObject | undefined
  if (!paths || typeof paths !== 'object') return []

  const endpoints: Endpoint[] = []
  for (const [pathKey, methods] of Object.entries(paths)) {
    if (!methods || typeof methods !== 'object') continue
    for (const [methodKey, op] of Object.entries(methods as ProtoObject)) {
      const method = methodKey.toUpperCase()
      if (
        !['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'].includes(
          method
        )
      )
        continue

      const opObj = op as ProtoObject
      const operationId = String(opObj.operationId ?? '')
      const name = operationId || `${method} ${pathKey}`

      const params = collectParams(
        opObj,
        methods as ProtoObject,
        root as ProtoObject
      )
      const qs = params.qs
      const headers = params.headers

      const { schema, example } = requestBodySchema(opObj)
      const json = schema
        ? synthesizeFromJsonSchema(schema, components)
        : example
          ? synthesizeFromExample(example)
          : undefined

      const url = base ? joinUrl(base, pathKey) : pathKey

      endpoints.push({ name, method, url, headers, qs, json })
    }
  }

  return endpoints
}

function collectParams(
  op: ProtoObject,
  _parent: ProtoObject,
  _root: ProtoObject
): {
  qs?: Record<string, string | number | boolean>
  headers?: Record<string, string>
} {
  const allParams: ProtoObject[] = Array.isArray(op.parameters)
    ? (op.parameters as ProtoObject[])
    : []
  const qs: Record<string, string | number | boolean> = {}
  const headers: Record<string, string> = {}

  for (const p of allParams) {
    const loc = String(p.in ?? '')
    const name = String(p.name ?? '')
    const schema = (p.schema as ProtoObject | undefined) ?? {}
    const val = synthesizeFromJsonSchema(schema)
    if (!name) continue
    if (loc === 'query') qs[name] = val as string | number | boolean
    if (loc === 'header') headers[name] = String(val)
  }

  return {
    qs: Object.keys(qs).length ? qs : undefined,
    headers: Object.keys(headers).length ? headers : undefined
  }
}

function requestBodySchema(op: ProtoObject): {
  schema?: ProtoObject
  example?: unknown
} {
  const rb = op.requestBody as ProtoObject | undefined
  if (!rb) return {}
  const content = rb.content as ProtoObject | undefined
  if (!content || typeof content !== 'object') return {}

  const jsonLike =
    (content['application/json'] as ProtoObject | undefined) ||
    (content['application/*+json'] as ProtoObject | undefined) ||
    (content['text/json'] as ProtoObject | undefined)

  if (!jsonLike) return {}

  const schema = (jsonLike.schema as ProtoObject | undefined) ?? undefined
  const example =
    (jsonLike.example as unknown) ??
    (Array.isArray(jsonLike.examples)
      ? jsonLike.examples[0]
      : jsonLike.examples && typeof jsonLike.examples === 'object'
        ? Object.values(jsonLike.examples as ProtoObject)[0]
        : undefined)

  return { schema, example }
}

// ---------- Synthesis ----------

export function synthesizeFromExample(example: unknown): unknown {
  if (example === null || example === undefined) return example
  if (Array.isArray(example)) {
    const len = Math.max(1, Math.min(3, example.length || 1))
    return Array.from({ length: len }, () => synthesizeFromExample(example[0]))
  }
  if (typeof example === 'object') {
    const out: ProtoObject = {}
    for (const [k, v] of Object.entries(example as ProtoObject)) {
      out[k] = synthesizeFromExample(v)
    }
    return out
  }
  switch (typeof example) {
    case 'string':
      return randWord()
    case 'number':
      return randNumber()
    case 'boolean':
      return randBoolean()
    default:
      return randText()
  }
}

function synthesizeFromJsonSchema(
  schema: ProtoObject,
  components?: ProtoObject
): unknown {
  if (!schema || typeof schema !== 'object') return randWord()

  // Resolve $ref
  if (typeof schema.$ref === 'string' && components) {
    const resolved = resolveRef(schema.$ref as string, components)
    if (resolved) return synthesizeFromJsonSchema(resolved, components)
  }

  // Handle enums
  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    const i = Math.floor(Math.random() * schema.enum.length)
    return schema.enum[i]
  }

  const type = schema.type as string | string | undefined
  const format = schema.format as string | undefined

  // Nullable
  if (schema.nullable === true) {
    return Math.random() < 0.1
      ? null
      : synthesizeFromJsonSchema({ ...schema, nullable: false }, components)
  }

  // OneOf/AnyOf/AllOf
  if (Array.isArray(schema.oneOf) && schema.oneOf.length) {
    const pick = schema.oneOf[Math.floor(Math.random() * schema.oneOf.length)]
    return synthesizeFromJsonSchema(pick as ProtoObject, components)
  }
  if (Array.isArray(schema.anyOf) && schema.anyOf.length) {
    const pick = schema.anyOf[Math.floor(Math.random() * schema.anyOf.length)]
    return synthesizeFromJsonSchema(pick as ProtoObject, components)
  }
  if (Array.isArray(schema.allOf) && schema.allOf.length) {
    // Merge shallowly
    const merged: ProtoObject = {}
    for (const s of schema.allOf as ProtoObject[]) {
      const val = synthesizeFromJsonSchema(s, components)
      if (val && typeof val === 'object' && !Array.isArray(val))
        Object.assign(merged, val as ProtoObject)
    }
    return Object.keys(merged).length ? merged : randWord()
  }

  // Primitive synthesis
  if (
    type === 'string' ||
    (Array.isArray(type) && type.includes('string')) ||
    (!type && format)
  ) {
    switch (format) {
      case 'uuid':
      case 'guid':
        return randUuid()
      case 'uri':
      case 'url':
        return randUrl()
      case 'email':
        return randEmail()
      case 'username':
        return randUserName()
      case 'password':
        return randPassword()
      case 'phone':
      case 'phone-number':
      case 'tel':
        return randPhoneNumber()
      case 'date-time':
      case 'date':
        return randPastDate().toISOString()
      case 'city':
        return randCity()
      case 'street':
        return randStreetAddress()
      case 'postal-code':
      case 'zipcode':
      case 'zip':
        return randZipCode()
      case undefined:
      default:
        return randText()
    }
  }

  if (type === 'integer' || (Array.isArray(type) && type.includes('integer'))) {
    const min = (schema.minimum as number | undefined) ?? 0
    const max = (schema.maximum as number | undefined) ?? 1000
    return randNumber({ min, max })
  }

  if (type === 'number' || (Array.isArray(type) && type.includes('number'))) {
    const min = (schema.minimum as number | undefined) ?? 0
    const max = (schema.maximum as number | undefined) ?? 1000
    return randNumber({ min, max })
  }

  if (type === 'boolean' || (Array.isArray(type) && type.includes('boolean'))) {
    return randBoolean()
  }

  if (isNonEmptyArray(type) || (Array.isArray(type) && type.includes('array'))) {
    const items = (schema.items as ProtoObject | undefined) ?? {}
    const minItems = (schema.minItems as number | undefined) ?? 1
    const maxItems =
      (schema.maxItems as number | undefined) ?? Math.max(1, minItems + 2)
    const len = Math.max(
      1,
      Math.min(3, randNumber({ min: minItems, max: maxItems }))
    )
    return Array.from({ length: len }, () =>
      synthesizeFromJsonSchema(items, components)
    )
  }

  // object
  const props = (schema.properties as ProtoObject | undefined) ?? {}
  const required = new Set(
    Array.isArray(schema.required) ? (schema.required as string[]) : []
  )
  const out: ProtoObject = {}
  for (const [k, v] of Object.entries(props)) {
    if (!required.has(k) && Math.random() < 0.1) continue
    out[k] = synthesizeFromJsonSchema(v as ProtoObject, components)
  }
  return out
}

function resolveRef(
  ref: string,
  components: ProtoObject
): ProtoObject | undefined {
  // Supports #/components/schemas/X and #/definitions/X
  const parts = ref.replace(/^#\//, '').split('/')
  let node: any = {
    components,
    definitions: (components as ProtoObject).definitions
  }
  for (const p of parts) {
    if (node[p] === undefined) return undefined
    node = node[p]
  }
  return node as ProtoObject
}




  function toArtilleryStep(ep: Endpoint): Record<string, ArtilleryRequest> {
    const methodKey = ep.method.toLowerCase()
    const request: ArtilleryRequest = { url: ep.url }
  
    if (ep.headers && isNonEmptyObject(ep.headers)) {
      request.headers = ep.headers
    }
    if (ep.qs && Object.keys(ep.qs).length) {
      request.qs = ep.qs
    }
    if (ep.json !== undefined) {
      request.json = ep.json
    } else if (ep.body !== undefined) {
      request.body = ep.body
    }
  
    return { [methodKey]: request }
  }

// ---------- URL helpers ----------

export function splitUrl(raw: string): {
  base?: string
  path: string
  qs?: Record<string, string | number | boolean>
} {
  try {
    const u = new URL(raw)
    const qs: Record<string, string> = {}
    for (const [k, v] of u.searchParams.entries()) qs[k] = v
    return {
      base: `${u.protocol}//${u.host}`,
      path: u.pathname || '/',
      qs: Object.keys(qs).length ? qs : undefined
    }
  } catch {
    // Not an absolute URL; try to split query manually
    const [path, query] = raw.split('?')
    const qs: Record<string, string> = {}
    if (query) {
      for (const pair of query.split('&')) {
        const [k, v] = pair.split('=')
        if (k) qs[decodeURIComponent(k)] = v ? decodeURIComponent(v) : ''
      }
    }
    return { path: path || '/', qs: Object.keys(qs).length ? qs : undefined }
  }
}

function joinUrl(base: string, path: string): string {
  if (!base) return path
  if (/^https?:\/\//i.test(path)) return path
  const b = base.endsWith('/') ? base.slice(0, -1) : base
  const p = path.startsWith('/') ? path : `/${path}`
  return `${b}${p}`
}

export function nameJoin(a?: string, b?: string): string {
  if (a && b) return `${a} - ${b}`
  return a || b || ''
}

function defaultTarget(root: ProtoObject): string | undefined {
  if (isOpenAPI(root) && Array.isArray(root.servers) && root.servers[0]?.url) {
    return String(root.servers[0].url)
  }
  // Postman collections often include full URLs per request; default to localhost
  return 'http://localhost:3000'
}
