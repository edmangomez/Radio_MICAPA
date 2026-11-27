import { z } from "zod";

export const RoleSchema = z.enum(["LISTENER", "EDITOR", "SUPER_ADMIN"]);
export type Role = z.infer<typeof RoleSchema>;

export const AdPlacementSchema = z.enum(["PLAYER_BANNER", "FEED_CARD"]);
export type AdPlacement = z.infer<typeof AdPlacementSchema>;

export const AdActionTypeSchema = z.enum(["WHATSAPP", "URL", "PHONE"]);
export type AdActionType = z.infer<typeof AdActionTypeSchema>;

export const EventTypeSchema = z.enum(["EVENT", "WEEKLY_ACTIVITY", "NOTICE"]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const DevicePlatformSchema = z.enum(["ios", "android", "web"]);
export type DevicePlatform = z.infer<typeof DevicePlatformSchema>;

export const PushTargetScreenSchema = z.enum(["radio", "event", "message", "feed"]);
export type PushTargetScreen = z.infer<typeof PushTargetScreenSchema>;

export const PushCategorySchema = z.enum([
  "PUSH",
  "EVENT",
  "WEEKLY_ACTIVITY",
  "NOTICE",
  "MESSAGE"
]);
export type PushCategory = z.infer<typeof PushCategorySchema>;

/**
 * Accepts either an internal `/api/v1/media/...` path or an external http(s) URL.
 */
export const MediaUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (value.startsWith("/api/v1/media/")) {
        return !value.includes("..") && !value.includes("\\") && value.length > "/api/v1/media/".length;
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Debe ser una URL http(s) válida o una ruta /api/v1/media/..." }
  );

const OptionalMediaUrlSchema = z
  .union([MediaUrlSchema, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v === "" ? null : v ?? undefined));

const OptionalTrimmedString = (max: number) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()
    .transform((v) => (v === "" ? null : v ?? undefined));

// ---- Auth & Users ----

export const RegisterSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido").toLowerCase(),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128),
  name: z.string().trim().min(2, "El nombre es requerido").max(100),
  phone: OptionalTrimmedString(30),
  client: z.enum(["web", "mobile"]).optional().default("mobile")
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido").toLowerCase(),
  password: z.string().min(1, "La contraseña es requerida").max(128),
  client: z.enum(["web", "mobile"]).optional().default("mobile")
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Contraseña actual requerida").max(128),
  newPassword: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres").max(128)
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;

export const DeleteByCredentialsSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido").toLowerCase(),
  password: z.string().min(1, "La contraseña es requerida").max(128)
});
export type DeleteByCredentialsInput = z.infer<typeof DeleteByCredentialsSchema>;

export const PublicUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  phone: z.string().nullable(),
  role: RoleSchema,
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()])
});
export type PublicUser = z.infer<typeof PublicUserSchema>;

export const CreateAdminUserSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido").toLowerCase(),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128),
  name: z.string().trim().min(2, "El nombre es requerido").max(100),
  phone: OptionalTrimmedString(30),
  role: RoleSchema.default("EDITOR")
});
export type CreateAdminUserInput = z.infer<typeof CreateAdminUserSchema>;

export const UpdateAdminUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: OptionalTrimmedString(30),
  role: RoleSchema.optional(),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128).optional()
});
export type UpdateAdminUserInput = z.infer<typeof UpdateAdminUserSchema>;

// ---- Station ----

export const StationConfigSchema = z.object({
  stationName: z.string().trim().min(1).max(120),
  slogan: z.string().trim().min(1).max(200),
  streamUrl: z.string().trim().url(),
  nowPlayingUrl: z.string().trim().url(),
  phone: z.string().nullable().optional(),
  whatsapp: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  showListenerCount: z.boolean()
});
export type StationConfig = z.infer<typeof StationConfigSchema>;

export const UpdateStationSettingsSchema = z.object({
  stationName: z.string().trim().min(2, "Nombre requerido").max(120),
  slogan: z.string().trim().min(2, "Eslogan requerido").max(200),
  streamUrl: z.string().trim().url("URL de stream inválida"),
  nowPlayingUrl: z.string().trim().url("URL de nowplaying inválida"),
  phone: OptionalTrimmedString(40),
  whatsapp: OptionalTrimmedString(40),
  address: OptionalTrimmedString(200),
  showListenerCount: z.boolean()
});
export type UpdateStationSettingsInput = z.infer<typeof UpdateStationSettingsSchema>;

// ---- Devices ----

export const RegisterDeviceSchema = z.object({
  expoPushToken: z.string().trim().min(10, "Token push inválido").max(255),
  platform: DevicePlatformSchema
});
export type RegisterDeviceInput = z.infer<typeof RegisterDeviceSchema>;

// ---- Ads ----

const AdBaseSchema = z.object({
  sponsorName: z.string().trim().min(2, "Nombre del patrocinador requerido").max(120),
  title: z.string().trim().min(2, "Título requerido").max(160),
  imageUrl: MediaUrlSchema,
  placement: AdPlacementSchema,
  actionType: AdActionTypeSchema,
  actionValue: z.string().trim().min(3, "Valor de acción requerido").max(300),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  isActive: z.boolean().default(true)
});

export const CreateAdSchema = AdBaseSchema.refine((data) => data.endsAt > data.startsAt, {
  message: "La fecha de fin debe ser posterior a la fecha de inicio",
  path: ["endsAt"]
});
export type CreateAdInput = z.infer<typeof CreateAdSchema>;

export const UpdateAdSchema = AdBaseSchema.partial().refine(
  (data) => {
    if (data.startsAt && data.endsAt) {
      return data.endsAt > data.startsAt;
    }
    return true;
  },
  {
    message: "La fecha de fin debe ser posterior a la fecha de inicio",
    path: ["endsAt"]
  }
);
export type UpdateAdInput = z.infer<typeof UpdateAdSchema>;

export const TrackAdSchema = z.object({
  type: z.enum(["impression", "click"])
});
export type TrackAdInput = z.infer<typeof TrackAdSchema>;

// ---- Events ----

const EventBaseSchema = z.object({
  title: z.string().trim().min(2, "Título requerido").max(160),
  description: z.string().trim().min(2, "Descripción requerida").max(5000),
  type: EventTypeSchema.default("EVENT"),
  dayOfWeek: OptionalTrimmedString(30),
  eventDate: z
    .union([z.coerce.date(), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" ? null : v ?? undefined)),
  location: OptionalTrimmedString(200),
  imageUrl: OptionalMediaUrlSchema,
  isPublished: z.boolean().default(true),
  sendPush: z.boolean().optional().default(false)
});

export const CreateEventSchema = EventBaseSchema;
export type CreateEventInput = z.infer<typeof CreateEventSchema>;

export const UpdateEventSchema = EventBaseSchema.partial();
export type UpdateEventInput = z.infer<typeof UpdateEventSchema>;

// ---- Pastor Messages ----

const MessageBaseSchema = z.object({
  title: z.string().trim().min(2, "Título requerido").max(180),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug inválido")
    .min(2)
    .max(180)
    .optional(),
  category: z.string().trim().min(2, "Categoría requerida").max(80),
  author: z.string().trim().min(2).max(120).optional().default("Pastor Principal MICAPA"),
  body: z.string().trim().min(5, "Contenido requerido").max(50000),
  coverImageUrl: OptionalMediaUrlSchema,
  audioUrl: OptionalMediaUrlSchema,
  videoUrl: OptionalMediaUrlSchema,
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  publishedAt: z.coerce.date().optional(),
  sendPush: z.boolean().optional().default(false)
});

export const CreateMessageSchema = MessageBaseSchema;
export type CreateMessageInput = z.infer<typeof CreateMessageSchema>;

export const UpdateMessageSchema = MessageBaseSchema.partial();
export type UpdateMessageInput = z.infer<typeof UpdateMessageSchema>;

// ---- Push Notifications ----

export const SendPushSchema = z.object({
  title: z.string().trim().min(2, "Título requerido").max(100),
  body: z.string().trim().min(2, "Mensaje requerido").max(300),
  category: PushCategorySchema.optional().default("PUSH"),
  targetScreen: PushTargetScreenSchema.nullable().optional(),
  targetId: OptionalTrimmedString(100)
});
export type SendPushInput = z.infer<typeof SendPushSchema>;
