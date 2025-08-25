import { ProtoObject } from '../parseSchema'

export interface ArtilleryRequest {
  url: string
  headers?: Record<string, string>
  qs?: Record<string, string | number | boolean>
  json?: unknown
  body?: string
}

export interface Endpoint {
  name: string
  method: string
  url: string
  headers?: Record<string, string>
  qs?: Record<string, string | number | boolean>
  json?: unknown
  body?: string
}

export interface ArtilleryScript {
  config: {
    target?: string
    phases: { duration: number; arrivalRate: number }[]
    // Keep config simple & portable; users can extend later
  }
  scenarios: {
    name: string
    flow: ProtoObject[]
  }[]
}
