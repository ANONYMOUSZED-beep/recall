import type { Save as PrismaSave } from "@prisma/client";
import type { EvaluableSave, TriggerData, TriggerType } from "./triggers/types";

// The DB stores triggerData as a JSON string and triggerType as a plain string.
// These helpers give the rest of the app typed objects to work with.

export interface SaveDTO {
  id: string;
  url: string;
  title: string;
  description: string | null;
  faviconUrl: string | null;
  imageUrl: string | null;
  intentText: string;
  triggerType: TriggerType;
  triggerData: TriggerData;
  status: string;
  lastSurfacedAt: string | null;
  createdAt: string;
}

export function toDTO(row: PrismaSave): SaveDTO {
  return {
    id: row.id,
    url: row.url,
    title: row.title,
    description: row.description,
    faviconUrl: row.faviconUrl,
    imageUrl: row.imageUrl,
    intentText: row.intentText,
    triggerType: row.triggerType as TriggerType,
    triggerData: JSON.parse(row.triggerData) as TriggerData,
    status: row.status,
    lastSurfacedAt: row.lastSurfacedAt ? row.lastSurfacedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** A DTO is already shaped for the engine; this just narrows the type. */
export function toEvaluable(dto: SaveDTO): SaveDTO & EvaluableSave {
  return dto;
}
