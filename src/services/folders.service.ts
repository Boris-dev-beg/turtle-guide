import { FolderStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

// ! Possibles situtation
export type DiagnosticFolderStatus =
  | "CREATED"
  | "EXISTING_ACTIVE"
  | "EXISTING_COMPLETED";

// ! Commun include
const diagnosticFolderInclude = {
  procedure: {
    include: {
      category: true,
    },
  },

  location: true,

  progression: true,

  process: {
    include: {
      steps: {
        include: {
          administrativeBody: true,
          documents: true,
          fraudAlerts: { where: { status: "APPROVED" } },
        },
      },
    },
  },
} as const;

// ! Active folder status
const ACTIVE_FOLDER_STATUSES = ["CREATED", "PENDING"] as const;

function serializeLocation<T extends { latitude: unknown; longitude: unknown }>(
  location: T,
) {
  return {
    ...location,
    latitude: location.latitude == null ? null : Number(location.latitude),
    longitude: location.longitude == null ? null : Number(location.longitude),
  };
}

export const FolderServices = {
  // ! Get all folder
  async getAll(userId: string) {
    const folders = await prisma.folder.findMany({
      where: {
        userId: userId,
      },
      include: {
        procedure: {
          include: {
            category: true,
          },
        },
        location: true,
        progression: true,
      },
    });

    return folders.map((folder) => ({
      ...folder,
      location: folder.location ? serializeLocation(folder.location) : null,
    }));
  },

  // ! Get or Create Folder
  async getOrCreateDiagnosticFolder({
    userId,
    procedureId,
    name,
  }: {
    userId: string;
    procedureId: string;
    name: string;
  }) {
    // ? Search active folder
    const activeFolder = await prisma.folder.findFirst({
      where: {
        userId,
        procedureId,
        status: {
          in: [...ACTIVE_FOLDER_STATUSES],
        },
      },

      include: diagnosticFolderInclude,
      orderBy: {
        updatedAt: "desc",
      },
    });

    // ? If active folder was found
    if (activeFolder) {
      return {
        status: "EXISTING_ACTIVE" as const,
        folder: {
          ...activeFolder,
          location: activeFolder.location
            ? serializeLocation(activeFolder.location)
            : null,
        },
      };
    }

    // ? ELSE: Search previous folder
    const previousFolder = await prisma.folder.findFirst({
      where: {
        userId,
        procedureId,
        status: {
          in: ["ENDED", "CLOSED"],
        },
      },

      include: diagnosticFolderInclude,

      orderBy: {
        updatedAt: "desc",
      },
    });

    // ? Previous folder was found, return it.
    if (previousFolder) {
      return {
        status: "EXISTING_COMPLETED" as const,
        folder: {
          ...previousFolder,
          location: previousFolder.location
            ? serializeLocation(previousFolder.location)
            : null,
        },
      };
    }

    // ? ELSE: Create one folder
    const newFolder = await prisma.folder.create({
      data: {
        userId,
        procedureId,
        name,
        status: "CREATED",
      },

      include: diagnosticFolderInclude,
    });

    // ? Then return it
    return {
      status: "CREATED" as const,
      folder: {
        ...newFolder,
        location: newFolder.location
          ? serializeLocation(newFolder.location)
          : null,
      },
    };
  },

  // ! Get one folder
  async getOneFolder(id: string, userId: string) {
    const folder = await prisma.folder.findUnique({
      where: {
        id,
        userId,
      },
      include: {
        procedure: {
          include: {
            category: true,
          },
        },
        location: true,
        progression: {
          include: {
            currentQuestion: true,
          },
        },
        answers: {
          include: {
            option: {
              include: {
                question: true,
              },
            },
          },
          orderBy: {
            answeredAt: "asc",
          },
        },
        process: {
          include: {
            steps: {
              include: {
                administrativeBody: {
                  include: {
                    administrativeUnits: {
                      include: {
                        location: true,
                        areaServed: {
                          select: {
                            id: true,
                            name: true,
                            locationId: true,
                          },
                        },
                      },
                    },
                  },
                },

                documents: true,

                fraudAlerts: { where: { status: "APPROVED" } },
              },
            },
          },
        },
      },
    });

    if (!folder) return null;

    return {
      ...folder,
      location: folder.location ? serializeLocation(folder.location) : null,
      process: folder.process
        ? {
            ...folder.process,
            steps: folder.process.steps.map((step) => ({
              ...step,
              administrativeBody: step.administrativeBody
                ? {
                    ...step.administrativeBody,
                    administrativeUnits:
                      step.administrativeBody.administrativeUnits.map(
                        (unit) => ({
                          ...unit,
                          location: serializeLocation(unit.location),
                        }),
                      ),
                  }
                : null,
            })),
          }
        : null,
    };
  },

  // ! Create folder
  async createFolder(data: {
    userId: string;
    name: string;
    procedureId: string;
  }) {
    return await prisma.folder.create({
      data: {
        userId: data.userId,
        name: data.name,
        procedureId: data.procedureId,
      },
    });
  },

  // ! Update folder status
  async updateFolder(data: {
    id: string;
    userId: string;
    processId: string;
    status: FolderStatus;
  }) {
    return await prisma.folder.update({
      where: {
        id: data.id,
        userId: data.userId,
      },
      data: {
        status: data.status,
        processId: data.processId,
      },
    });
  },

  // ! Update folder location
  async updateFolderLocation(data: {
    id: string;
    userId: string;
    locationId: string;
  }) {
    return await prisma.folder.update({
      where: {
        id: data.id,
        userId: data.userId,
      },
      data: {
        locationId: data.locationId,
      },
    });
  },

  // ! Update folder progression
  async updateFolderProgression(data: {
    id: string;
    userId: string;
    progressionId: string;
  }) {
    return await prisma.folder.update({
      where: {
        id: data.id,
        userId: data.userId,
      },
      data: {
        progression: { connect: { id: data.progressionId } },
      },
    });
  },

  // AJOUTÉ - Recommence le diagnostic sur le même dossier en effaçant ses réponses et sa progression.
  async resetDiagnostic({ id, userId }: { id: string; userId: string }) {
    return prisma.$transaction(async (transaction) => {
      const folder = await transaction.folder.findFirst({
        where: { id, userId },
        select: { id: true },
      });

      if (!folder) {
        throw new Error("Dossier introuvable");
      }

      await transaction.answer.deleteMany({ where: { folderId: id } });
      await transaction.progression.deleteMany({ where: { folderId: id } });

      return transaction.folder.update({
        where: { id, userId },
        data: {
          status: "CREATED",
          processId: null,
          locationId: null,
        },
      });
    });
  },

  // ! Delete Folder
  async deleteFolder(id: string, userId: string) {
    return await prisma.folder.delete({
      where: {
        id,
        userId,
      },
    });
  },
};
