import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { ApiError, handleRouteError, jsonCreated } from "@/lib/http";
import { getStorageService, type StorageFolder } from "@/lib/storage";

const ADMIN_ROLES = [Role.EDITOR, Role.SUPER_ADMIN] as const;

export async function POST(request: Request) {
  try {
    await requireRole(request, ADMIN_ROLES);

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new ApiError(400, "MISSING_FILE", "Debes adjuntar un archivo en el campo 'file'");
    }

    const folderField = formData.get("folder");
    let folder: StorageFolder | undefined;
    if (typeof folderField === "string" && folderField !== "") {
      if (folderField !== "images" && folderField !== "audio") {
        throw new ApiError(400, "INVALID_FOLDER", "Carpeta inválida (usa 'images' o 'audio')");
      }
      folder = folderField;
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const storage = getStorageService();
    const saved = await storage.save({
      buffer,
      mimeType: file.type,
      originalName: file.name,
      folder
    });

    return jsonCreated({ file: saved });
  } catch (error) {
    return handleRouteError(error);
  }
}
