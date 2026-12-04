import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "./prisma";
import {
  createProject,
  deleteProject,
  getProjectById,
  getProjectBySlug,
  listProjects,
  updateProject,
} from "./projectStore";

vi.mock("./prisma", () => ({
  prisma: {
    project: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    technology: {
      upsert: vi.fn(),
    },
  },
}));

const validProject = {
  title: "Sample Project",
  summary: "A summary",
  description: "A description",
  tech: ["Python"],
  link: "https://github.com/tanxsh/sample",
};

type MockFn = ReturnType<typeof vi.fn>;

const prismaMock = prisma as unknown as {
  project: Record<
    "findMany" | "findUnique" | "create" | "update" | "delete",
    MockFn
  >;
  technology: Record<"upsert", MockFn>;
};

function dbRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "id-1",
    slug: "sample-project",
    title: "Sample Project",
    summary: "A summary",
    description: "A description",
    link: "https://github.com/tanxsh/sample",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    technologies: [{ id: "tech-1", name: "Python" }],
    ...overrides,
  };
}

describe("projectStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists projects oldest first with technologies mapped to tech names", async () => {
    prismaMock.project.findMany.mockResolvedValue([
      dbRow({ id: "id-1", createdAt: new Date("2026-01-01T00:00:00.000Z") }),
      dbRow({
        id: "id-2",
        slug: "older-project",
        createdAt: new Date("2025-01-01T00:00:00.000Z"),
        technologies: [{ id: "tech-2", name: "Go" }],
      }),
    ]);

    const projects = await listProjects();

    expect(prismaMock.project.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: "asc" },
      }),
    );
    expect(projects.map((project) => project.id)).toEqual(["id-1", "id-2"]);
    expect(projects[1]?.tech).toEqual(["Go"]);
  });

  it("returns no projects when the database is empty", async () => {
    prismaMock.project.findMany.mockResolvedValue([]);
    prismaMock.project.findUnique.mockResolvedValue(null);

    expect(await listProjects()).toEqual([]);
    expect(await getProjectById("any-id")).toBeUndefined();
    expect(await getProjectBySlug("any-slug")).toBeUndefined();
  });

  it("creates a project with a generated slug, connecting its technologies", async () => {
    prismaMock.project.findMany.mockResolvedValue([{ slug: "other-project" }]);
    prismaMock.technology.upsert.mockResolvedValue({
      id: "tech-1",
      name: "Python",
    });
    prismaMock.project.create.mockResolvedValue(dbRow());

    const stored = await createProject(validProject);

    expect(stored).toEqual({
      id: "id-1",
      slug: "sample-project",
      title: "Sample Project",
      summary: "A summary",
      description: "A description",
      tech: ["Python"],
      link: "https://github.com/tanxsh/sample",
    });
    expect(prismaMock.technology.upsert).toHaveBeenCalledWith({
      where: { name: "Python" },
      update: {},
      create: { name: "Python" },
    });
    expect(prismaMock.project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: "sample-project",
          technologies: { connect: [{ id: "tech-1" }] },
        }),
      }),
    );
  });

  it("makes slugs unique by appending -2 when the base slug is taken", async () => {
    prismaMock.project.findMany.mockResolvedValue([{ slug: "sample-project" }]);
    prismaMock.technology.upsert.mockResolvedValue({
      id: "tech-1",
      name: "Python",
    });
    prismaMock.project.create.mockResolvedValue(
      dbRow({ slug: "sample-project-2" }),
    );

    const stored = await createProject(validProject);

    expect(stored.slug).toBe("sample-project-2");
    expect(prismaMock.project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ slug: "sample-project-2" }),
      }),
    );
  });

  it("creates missing technologies and dedupes the tech list", async () => {
    prismaMock.project.findMany.mockResolvedValue([]);
    prismaMock.technology.upsert
      .mockResolvedValueOnce({ id: "tech-1", name: "Python" })
      .mockResolvedValueOnce({ id: "tech-2", name: "Go" });
    prismaMock.project.create.mockResolvedValue(dbRow());

    await createProject({ ...validProject, tech: ["Python", "Go", "Python"] });

    expect(prismaMock.technology.upsert).toHaveBeenCalledTimes(2);
    expect(prismaMock.project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          technologies: {
            connect: [{ id: "tech-1" }, { id: "tech-2" }],
          },
        }),
      }),
    );
  });

  it("finds projects by id and by slug", async () => {
    prismaMock.project.findUnique
      .mockResolvedValueOnce(dbRow())
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(dbRow())
      .mockResolvedValueOnce(null);

    expect((await getProjectById("id-1"))?.slug).toBe("sample-project");
    expect(await getProjectById("missing")).toBeUndefined();
    expect((await getProjectBySlug("sample-project"))?.id).toBe("id-1");
    expect(await getProjectBySlug("missing")).toBeUndefined();
  });

  it("updates a project keeping its id and slug, replacing technology links", async () => {
    prismaMock.project.findUnique.mockResolvedValue({ id: "id-1" });
    prismaMock.technology.upsert.mockResolvedValue({
      id: "tech-2",
      name: "Go",
    });
    prismaMock.project.update.mockResolvedValue(
      dbRow({
        summary: "New summary",
        technologies: [{ id: "tech-2", name: "Go" }],
      }),
    );

    const updated = await updateProject("id-1", {
      summary: "New summary",
      tech: ["Go"],
    });

    expect(updated?.id).toBe("id-1");
    expect(updated?.slug).toBe("sample-project");
    expect(updated?.summary).toBe("New summary");
    expect(updated?.tech).toEqual(["Go"]);
    expect(updated?.title).toBe("Sample Project");
    expect(prismaMock.project.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          summary: "New summary",
          technologies: { set: [{ id: "tech-2" }] },
        }),
      }),
    );
  });

  it("returns undefined when updating an unknown id", async () => {
    prismaMock.project.findUnique.mockResolvedValue(null);

    expect(await updateProject("missing-id", { summary: "x" })).toBeUndefined();
    expect(prismaMock.project.update).not.toHaveBeenCalled();
  });

  it("deletes a project and reports whether it existed", async () => {
    prismaMock.project.findUnique
      .mockResolvedValueOnce({ id: "id-1" })
      .mockResolvedValueOnce(null);
    prismaMock.project.delete.mockResolvedValue(dbRow());

    expect(await deleteProject("id-1")).toBe(true);
    expect(prismaMock.project.delete).toHaveBeenCalledWith({
      where: { id: "id-1" },
    });
    expect(await deleteProject("id-1")).toBe(false);
    expect(prismaMock.project.delete).toHaveBeenCalledTimes(1);
  });
});
