import { LayoutList } from 'lucide-react';
import { newProject } from '../../model/defaults';
import type { CustomSection as CustomSectionData, ProjectEntry } from '../../model/types';
import { EntryList } from '../EntryList';
import { FormSection, type SectionChrome } from '../FormSection';
import { ProjectFields } from './ProjectsSection';

interface Props extends SectionChrome {
  title: string;
  value: CustomSectionData;
  onChange: (entries: ProjectEntry[]) => void;
}

const LABELS = { name: 'Title', role: 'Subtitle', rolePlaceholder: 'Issuer, organisation…', tags: 'Tags' };

export function CustomSection({ title, value, onChange, ...chrome }: Props) {
  return (
    <FormSection id={value.id} title={title} icon={LayoutList} badge={value.entries.length} {...chrome}>
      <EntryList
        noun="entry"
        items={value.entries}
        create={newProject}
        summary={(e) => e.name || e.description || ''}
        onChange={onChange}
        renderItem={(e, update) => <ProjectFields value={e} update={update} labels={LABELS} />}
      />
    </FormSection>
  );
}
