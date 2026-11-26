import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getSeedConfig } from "./seed";

describe("Prisma schema & seed configuration", () => {
  it("resolves default seed config and honors environment overrides", () => {
    const defaults = getSeedConfig({});
    expect(defaults.adminEmail).toBe("admin@micapa.net");
    expect(defaults.adminPassword).toBe("MicapaAdmin2026!");
    expect(defaults.adminName).toBe("Administrador MICAPA");

    const custom = getSeedConfig({
      SEED_ADMIN_EMAIL: "  Pastor@Micapa.Net ",
      SEED_ADMIN_PASSWORD: "SuperSecretPassword123!",
      SEED_ADMIN_NAME: " Pastor Principal "
    });
    expect(custom.adminEmail).toBe("pastor@micapa.net");
    expect(custom.adminPassword).toBe("SuperSecretPassword123!");
    expect(custom.adminName).toBe("Pastor Principal");
  });

  it("defines all required models and enums in schema.prisma", () => {
    const schemaPath = path.resolve(__dirname, "schema.prisma");
    const schema = fs.readFileSync(schemaPath, "utf8");

    for (const enumName of ["enum Role", "enum AdPlacement", "enum AdActionType", "enum EventType"]) {
      expect(schema).toContain(enumName);
    }

    for (const modelName of [
      "model User",
      "model Device",
      "model Ad",
      "model Event",
      "model PastorMessage",
      "model PushNotification",
      "model StationSettings"
    ]) {
      expect(schema).toContain(modelName);
    }

    expect(schema).toContain("showListenerCount");
  });
});
