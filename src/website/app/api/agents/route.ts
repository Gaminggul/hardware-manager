import { NextResponse } from "next/server"
import { getAgents } from "@/lib/agents"

// Returns the agent list without URLs (URLs stay server-side)
export async function GET() {
  const agents = getAgents().map(({ id, name }) => ({ id, name }))
  return NextResponse.json(agents)
}
