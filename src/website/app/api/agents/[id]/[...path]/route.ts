import { NextRequest, NextResponse } from "next/server"
import { getAgent } from "@/lib/agents"

type Params = Promise<{ id: string; path: string[] }>

export async function GET(request: NextRequest, { params }: { params: Params }) {
  const { id, path } = await params
  const agent = getAgent(id)

  if (!agent) {
    return NextResponse.json({ error: "Unknown agent" }, { status: 404 })
  }

  const endpoint = path.join("/")
  const search = request.nextUrl.search
  const url = `${agent.url}/${endpoint}${search}`

  try {
    const headers: HeadersInit = {}
    if (agent.apiKey) headers["X-API-Key"] = agent.apiKey

    const res = await fetch(url, { cache: "no-store", headers, signal: AbortSignal.timeout(5_000) })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json(
      { error: `Could not reach agent at ${agent.url}` },
      { status: 502 },
    )
  }
}
