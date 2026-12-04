import { FolderGit2 } from 'lucide-react';
import { newProject } from '../../model/defaults';
import { optional } from '../../model/list';
import type { ProjectEntry } from '../../model/types';
import { EntryList } from '../EntryList';
import { DESCRIPTION_HINT, DESCRIPTION_PLACEHOLDER, FieldRow, TagListField, TextArea, TextField } from '../fields';
import { FormSection, type SectionChrome } from '../FormSection';

interface Props extends SectionChrome {
  title: string;
  value: ProjectEntry[];
  onChange: (next: ProjectEntry[]) => void;
}

const orUndefined = (list: string[]) => (list.length > 0 ? list : undefined);

const PROJECT_LABELS = { name: 'Name', role: 'Role', rolePlaceholder: 'Lead developer', tags: 'Tech' };

/** The fields of a project, also used for entries of custom sections. */
export function ProjectFields({
  value: p,
  update,
  labels = PROJECT_LABELS,
}: {
  value: ProjectEntry;
  update: (next: ProjectEntry) => void;
  labels?: typeof PROJECT_LABELS;
}) {
  return (
    <>
      <FieldRow>
        <TextField label={labels.name} field="name" value={p.name} onChange={(name) => update({ ...p, name })} />
        <TextField
          label={labels.role}
          field="role"
          value={p.role}
          placeholder={labels.rolePlaceholder}
          onChange={(role) => update({ ...p, role: optional(role) })}
        />
      </FieldRow>
      <FieldRow>
        <TextField
          label="Start"
          field="start"
          value={p.start}
          onChange={(start) => update({ ...p, start: optional(start) })}
        />
        <TextField label="End" value={p.end} onChange={(end) => update({ ...p, end: optional(end) })} />
      </FieldRow>
      <TextField
        label="URL"
        type="url"
        value={p.url}
        onChange={(url) => update({ ...p, url: optional(url) })}
      />
      <TextArea
        label="Description"
        field="description"
        rows={6}
        value={p.description}
        placeholder={DESCRIPTION_PLACEHOLDER}
        hint={DESCRIPTION_HINT}
        rich
        onChange={(description) => update({ ...p, description: optional(description) })}
      />
      <TagListField
        label={labels.tags}
        field="tech"
        value={p.tech}
        onChange={(tech) => update({ ...p, tech: orUndefined(tech) })}
      />
    </>
  );
}

export function ProjectsSection({ title, value, onChange, ...chrome }: Props) {
  return (
    <FormSection id="projects" title={title} icon={FolderGit2} badge={value.length} {...chrome}>
      <EntryList
        noun="project"
        items={value}
        create={newProject}
        summary={(p) => p.name}
        onChange={onChange}
        renderItem={(p, update) => <ProjectFields value={p} update={update} />}
      />
    </FormSection>
  );
}
