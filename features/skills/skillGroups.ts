export const skillGroups = [
  {
    id: "frontend",
    title: "Frontend",
    verb: "Build the interface",
    color: "#91b7f7",
    branches: [
      { name: "Languages", skills: ["JavaScript", "TypeScript"] },
      { name: "Frameworks & libraries", skills: ["React", "Next.js"] },
      { name: "Real-time communication", skills: ["WebRTC"] },
    ],
  },
  {
    id: "backend",
    title: "Backend & data",
    verb: "Design services and store data",
    color: "#63dfae",
    branches: [
      { name: "Services", skills: ["Node.js", "Python", "Flask", "REST APIs"] },
      {
        name: "Data & processing",
        skills: ["PostgreSQL", "MongoDB", "Redis", "Queues", "Background jobs"],
      },
      {
        name: "Software design",
        skills: ["Design patterns", "SOLID", "YAGNI", "Clean code"],
      },
    ],
  },
  {
    id: "ai",
    title: "AI & integrations",
    verb: "Connect agents to applications",
    color: "#c4a4ed",
    branches: [
      { name: "Models", skills: ["LLM integrations", "Gemini", "Groq"] },
      {
        name: "Agents",
        skills: [
          "MCP servers",
          "Tool calling",
          "Human-in-the-loop approvals",
          "Output validation",
          "PII redaction",
        ],
      },
      {
        name: "Integrations",
        skills: [
          "n8n",
          "Zapier",
          "Make",
          "Google Classroom",
          "Drive",
          "Gmail",
          "WhatsApp",
        ],
      },
    ],
  },
  {
    id: "infrastructure",
    title: "Infrastructure",
    verb: "Deploy and scale systems",
    color: "#edbf72",
    branches: [
      { name: "Delivery", skills: ["Docker", "AWS", "Git", "CI/CD"] },
      {
        name: "Operations",
        skills: [
          "Linux administration",
          "Networking",
          "Firewalls",
          "Access control",
        ],
      },
      {
        name: "Performance",
        skills: [
          "Low-level optimization",
          "Software scaling",
          "Load testing",
          "Autocannon",
        ],
      },
    ],
  },
] as const;
