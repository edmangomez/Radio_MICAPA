import path from "node:path";
import { pathToFileURL } from "node:url";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_STATION_CONFIG } from "@micapa/shared";

export interface SeedConfig {
  adminEmail: string;
  adminPassword: string;
  adminName: string;
}

/**
 * Resolves initial SUPER_ADMIN seed settings from environment variables with safe defaults.
 */
export function getSeedConfig(
  env: Record<string, string | undefined> = process.env
): SeedConfig {
  return {
    adminEmail: (env.SEED_ADMIN_EMAIL || "admin@micapa.net").trim().toLowerCase(),
    adminPassword: env.SEED_ADMIN_PASSWORD || "MicapaAdmin2026!",
    adminName: (env.SEED_ADMIN_NAME || "Administrador MICAPA").trim()
  };
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  const config = getSeedConfig();
  const passwordHash = await bcrypt.hash(config.adminPassword, 12);

  try {
    await prisma.user.upsert({
      where: { email: config.adminEmail },
      update: {
        name: config.adminName,
        role: Role.SUPER_ADMIN
      },
      create: {
        email: config.adminEmail,
        passwordHash,
        name: config.adminName,
        role: Role.SUPER_ADMIN
      }
    });

    await prisma.stationSettings.upsert({
      where: { id: DEFAULT_STATION_CONFIG.id },
      update: {},
      create: {
        id: DEFAULT_STATION_CONFIG.id,
        stationName: DEFAULT_STATION_CONFIG.stationName,
        slogan: DEFAULT_STATION_CONFIG.slogan,
        streamUrl: DEFAULT_STATION_CONFIG.streamUrl,
        nowPlayingUrl: DEFAULT_STATION_CONFIG.nowPlayingUrl,
        phone: DEFAULT_STATION_CONFIG.phone,
        whatsapp: DEFAULT_STATION_CONFIG.whatsapp,
        address: DEFAULT_STATION_CONFIG.address,
        showListenerCount: DEFAULT_STATION_CONFIG.showListenerCount
      }
    });

    console.log(`Seed completado: SUPER_ADMIN (${config.adminEmail}) y StationSettings (${DEFAULT_STATION_CONFIG.id}).`);
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution && !process.env.VITEST) {
  main().catch((error: unknown) => {
    console.error("Error ejecutando prisma seed:", error);
    process.exit(1);
  });
}
