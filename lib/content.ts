import "server-only";
import { leonardoContent } from "@/data/leonardo";
import { references } from "@/data/references";
import type { LeonardoSectionContent, ReferenceItem } from "@/types/content";

/**
 * Content facade. Pages never import from /data directly — they call these
 * async functions. A future admin dashboard / CMS replaces the bodies here
 * (database query, headless CMS fetch) without touching any component.
 */
export async function getReferences(): Promise<ReferenceItem[]> {
  return references;
}

export async function getLeonardoContent(): Promise<LeonardoSectionContent[]> {
  return leonardoContent;
}