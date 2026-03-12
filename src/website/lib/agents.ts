export interface AgentConfig {
  id: string
  name: string
  url: string
  apiKey?: string
}

export interface AgentPublic {
  id: string
  name: string
}

export function getAgents(): AgentConfig[] {
  const raw = process.env.AGENTS
  if (!raw) {
    return [{ id: "local", name: "localhost", url: "http://localhost:33333" }]
  }
  try {
    return JSON.parse(raw)
  } catch {
    console.error("Failed to parse AGENTS env var — expected JSON array")
    return []
  }
}

export function getAgent(id: string): AgentConfig | undefined {
  return getAgents().find((a) => a.id === id)
}
