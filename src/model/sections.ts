import { isCustomSectionId, newCustomSection } from './defaults';
import { insertAt } from './list';
import type { CustomSection, CustomSectionId, CvDocument, SectionConfig } from './types';

/**
 * The shown version's sections, in order. Custom sections are shared content
 * but each version lists its own order, so a version that has not placed one
 * yet gets it at the end, and one that still lists a removed one skips it.
 */
export function sectionsOf(doc: CvDocument): SectionConfig[] {
  const custom = new Set<string>((doc.custom ?? []).map((c) => c.id));
  const listed = doc.meta.sections.filter((s) => !isCustomSectionId(s.id) || custom.has(s.id));
  const seen = new Set<string>(listed.map((s) => s.id));
  const missing = (doc.custom ?? []).filter((c) => !seen.has(c.id));
  return [...listed, ...missing.map((c): SectionConfig => ({ id: c.id, visible: true }))];
}

function withCustom(doc: CvDocument, custom: CustomSection[], sections: SectionConfig[]): CvDocument {
  const out: CvDocument = { ...doc, custom, meta: { ...doc.meta, sections } };
  if (custom.length === 0) delete out.custom;
  return out;
}

export function addCustomSection(doc: CvDocument, name: string): { doc: CvDocument; id: CustomSectionId } {
  const section = newCustomSection(name.trim());
  const sections: SectionConfig[] = [...sectionsOf(doc), { id: section.id, visible: true }];
  return { doc: withCustom(doc, [...(doc.custom ?? []), section], sections), id: section.id };
}

/** Removes a custom section and its entries, returning how to put them back. */
export function removeCustomSection(
  doc: CvDocument,
  id: CustomSectionId,
): { doc: CvDocument; restore: (current: CvDocument) => CvDocument } {
  const custom = doc.custom ?? [];
  const sections = sectionsOf(doc);
  const index = custom.findIndex((c) => c.id === id);
  const position = sections.findIndex((s) => s.id === id);
  if (index < 0) return { doc, restore: (current) => current };
  const removed = custom[index];
  const config = sections[position];
  return {
    doc: withCustom(
      doc,
      custom.filter((c) => c.id !== id),
      sections.filter((s) => s.id !== id),
    ),
    restore: (current) => {
      if (current.custom?.some((c) => c.id === id)) return current;
      const others = current.meta.sections.filter((s) => s.id !== id);
      return withCustom(current, insertAt(current.custom ?? [], index, removed), insertAt(others, position, config));
    },
  };
}
