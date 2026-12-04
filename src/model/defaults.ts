import { DEFAULT_TEMPLATE_ID } from '../templates/registry';
import { newId } from './id';
import {
  CV_SCHEMA_VERSION,
  SECTION_IDS,
  type BuiltinSectionId,
  type ContactItem,
  type CustomSection,
  type CustomSectionId,
  type CvDocument,
  type EducationEntry,
  type ExperienceEntry,
  type LanguageEntry,
  type LinkItem,
  type ProjectEntry,
  type SectionConfig,
  type SectionId,
  type SkillGroup,
} from './types';

export const SECTION_LABELS: Record<BuiltinSectionId, string> = {
  about: 'About',
  skills: 'Skills',
  experience: 'Experience',
  projects: 'Projects',
  education: 'Education',
  languages: 'Languages',
};

export const DEFAULT_SECTION_ORDER: readonly BuiltinSectionId[] = [
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'languages',
];

export function defaultSections(): SectionConfig[] {
  return DEFAULT_SECTION_ORDER.map((id) => ({ id, visible: true }));
}

export function isSectionId(value: unknown): value is BuiltinSectionId {
  return typeof value === 'string' && (SECTION_IDS as readonly string[]).includes(value);
}

export function isCustomSectionId(value: unknown): value is CustomSectionId {
  return typeof value === 'string' && value.startsWith('custom-');
}

/** A section's name before any per-version heading override. */
export function sectionLabel(id: SectionId, custom?: readonly CustomSection[]): string {
  if (!isCustomSectionId(id)) return SECTION_LABELS[id];
  return custom?.find((c) => c.id === id)?.name.trim() || 'New section';
}

export function sectionTitle(config: SectionConfig, custom?: readonly CustomSection[]): string {
  return config.title?.trim() || sectionLabel(config.id, custom);
}

export function emptyDocument(): CvDocument {
  return {
    version: CV_SCHEMA_VERSION,
    meta: { title: 'Untitled CV', templateId: DEFAULT_TEMPLATE_ID, sections: defaultSections() },
    identity: { name: '', contact: [] },
    skills: [],
    education: [],
    projects: [],
    experience: [],
    languages: [],
  };
}

export const newCustomSection = (name: string): CustomSection => ({ id: `custom-${newId()}`, name, entries: [] });
export const newContact = (): ContactItem => ({ id: newId(), kind: 'email', value: '' });
export const newLink = (): LinkItem => ({ id: newId(), url: '' });
export const newSkillGroup = (): SkillGroup => ({ id: newId(), name: '', items: [] });
export const newEducation = (): EducationEntry => ({ id: newId(), institution: '' });
export const newProject = (): ProjectEntry => ({ id: newId(), name: '' });
export const newExperience = (): ExperienceEntry => ({ id: newId(), title: '', org: '' });
export const newLanguage = (): LanguageEntry => ({ id: newId(), name: '' });
