export const skillGroups = [
  {
    id: "frontend",
    title: "Frontend",
    verb: "Build the interface",
    color: "#91b7f7",
    branches: [
      { name: "Application", skills: ["TypeScript", "React", "Next.js"] },
      {
        name: "Styling",
        skills: ["Tailwind CSS"],
      },
    ],
  },
  {
    id: "backend",
    title: "Backend & data",
    verb: "Model the business",
    color: "#63dfae",
    branches: [
      {
        name: "Services & jobs",
        skills: [
          "Node.js",
          "Express",
          "REST APIs",
          "Python / Flask",
          "Schema validation",
          "Bun",
          "Middleware",
        ],
      },
      {
        name: "Persistence",
        skills: ["PostgreSQL", "Prisma", "Drizzle ORM", "MongoDB", "Supabase"],
      },
      {
        name: "Practices",
        skills: ["Git", "Vitest", "Integration testing", "Agile"],
      },
    ],
  },
  {
    id: "ai",
    title: "AI & integrations",
    verb: "Connect the workflows",
    color: "#c4a4ed",
    branches: [
      {
        name: "AI applications",
        skills: [
          "Prompt pipelines",
          "LLM output validation",
          "Gemini",
          "OpenRouter",
          "Workflow automation",
        ],
      },
      {
        name: "Access & providers",
        skills: ["WhatsApp", "WebRTC", "Google APIs"],
      },
    ],
  },
  {
    id: "infrastructure",
    title: "Infrastructure",
    verb: "Run the system",
    color: "#edbf72",
    branches: [
      {
        name: "Hosting & administration",
        skills: ["Linux", "Docker", "AWS EC2", "Nginx", "CI/CD"],
      },
      {
        name: "Networking",
        skills: ["DNS"],
      },
    ],
  },
] as const;
