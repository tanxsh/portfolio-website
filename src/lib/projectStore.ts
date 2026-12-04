import { prisma } from "./prisma";
import { slugifyTitle, uniqueSlug } from "./slug";
import type { ProjectFields } from "./validateProject";

export type Project = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  tech: string[];
  link: string;
};

const projectInclude = {
  technologies: {
    orderBy: { name: "asc" as const },
  },
};

type ProjectRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  link: string;
  technologies: { name: string }[];
};

function toProject(row: ProjectRow): Project {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    tech: row.technologies.map((technology) => technology.name),
    link: row.link,
  };
}

async function resolveTechnologies(names: string[]) {
  const uniqueNames = [...new Set(names)];

  return Promise.all(
    uniqueNames.map((name) =>
      prisma.technology.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    ),
  );
}

export async function listProjects(): Promise<Project[]> {
  const rows = await prisma.project.findMany({
    orderBy: { createdAt: "asc" },
    include: projectInclude,
  });

  return rows.map(toProject);
}

export async function getProjectById(id: string): Promise<Project | undefined> {
  const row = await prisma.project.findUnique({
    where: { id },
    include: projectInclude,
  });

  return row ? toProject(row) : undefined;
}

export async function getProjectBySlug(
  slug: string,
): Promise<Project | undefined> {
  const row = await prisma.project.findUnique({
    where: { slug },
    include: projectInclude,
  });

  return row ? toProject(row) : undefined;
}

export async function createProject(fields: ProjectFields): Promise<Project> {
  const existingSlugs = await prisma.project.findMany({
    select: { slug: true },
  });
  const technologies = await resolveTechnologies(fields.tech);

  const row = await prisma.project.create({
    data: {
      slug: uniqueSlug(
        slugifyTitle(fields.title),
        new Set(existingSlugs.map((project) => project.slug)),
      ),
      title: fields.title,
      summary: fields.summary,
      description: fields.description,
      link: fields.link,
      technologies: {
        connect: technologies.map((technology) => ({ id: technology.id })),
      },
    },
    include: projectInclude,
  });

  return toProject(row);
}

export async function updateProject(
  id: string,
  patch: Partial<ProjectFields>,
): Promise<Project | undefined> {
  const existing = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    return undefined;
  }

  const row = await prisma.project.update({
    where: { id },
    data: {
      ...(patch.title !== undefined && { title: patch.title }),
      ...(patch.summary !== undefined && { summary: patch.summary }),
      ...(patch.description !== undefined && { description: patch.description }),
      ...(patch.link !== undefined && { link: patch.link }),
      ...(patch.tech !== undefined && {
        technologies: {
          set: (await resolveTechnologies(patch.tech)).map((technology) => ({
            id: technology.id,
          })),
        },
      }),
    },
    include: projectInclude,
  });

  return toProject(row);
}

export async function deleteProject(id: string): Promise<boolean> {
  const existing = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    return false;
  }

  await prisma.project.delete({ where: { id } });
  return true;
}
