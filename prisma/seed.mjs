import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const inquiries = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "multi-agent-rag-research-assistant",
    name: "Jordan Lee",
    email: "jordan.lee@example.com",
    question:
      "Could this assistant handle scanned PDFs that need OCR before retrieval?",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    slug: "airbnb-california-market-analysis",
    name: "Priya Natarajan",
    email: "priya.natarajan@example.com",
    question:
      "Is the segment-specific model available as a dashboard we could try?",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    slug: "scu-analytics-showdown-spring-2026-roots-returns",
    name: "Samuel Okafor",
    email: "samuel.okafor@example.com",
    question:
      "What features would you add to the risk tiers for the next planting season?",
  },
];

async function main() {
  const raw = await readFile(path.join("data", "projects.json"), "utf8");
  const projects = JSON.parse(raw);

  for (const project of projects) {
    const technologies = await Promise.all(
      project.tech.map((name) =>
        prisma.technology.upsert({
          where: { name },
          update: {},
          create: { name },
        }),
      ),
    );

    await prisma.project.upsert({
      where: { slug: project.slug },
      update: {
        title: project.title,
        summary: project.summary,
        description: project.description,
        link: project.link,
        technologies: { set: technologies.map((tech) => ({ id: tech.id })) },
      },
      create: {
        id: project.id,
        slug: project.slug,
        title: project.title,
        summary: project.summary,
        description: project.description,
        link: project.link,
        technologies: { connect: technologies.map((tech) => ({ id: tech.id })) },
      },
    });
  }

  for (const inquiry of inquiries) {
    const project = await prisma.project.findUnique({
      where: { slug: inquiry.slug },
    });

    if (!project) {
      throw new Error(`Seed inquiry references unknown project slug: ${inquiry.slug}`);
    }

    await prisma.inquiry.upsert({
      where: { id: inquiry.id },
      update: {
        name: inquiry.name,
        email: inquiry.email,
        question: inquiry.question,
        projectId: project.id,
      },
      create: {
        id: inquiry.id,
        name: inquiry.name,
        email: inquiry.email,
        question: inquiry.question,
        projectId: project.id,
      },
    });
  }

  console.log("Seed completed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
