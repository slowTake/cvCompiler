import { ArrowDown, ArrowUp, Eye, EyeOff, ListOrdered, PanelLeft, PanelRight, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { isCustomSectionId, sectionLabel } from '../../model/defaults';
import { sectionTitleField } from '../../model/editTarget';
import { moveItem, optional, replaceAt } from '../../model/list';
import { sectionsOf } from '../../model/sections';
import type { CustomSectionId, CvDocument, CvMeta, SectionConfig, SectionSpacing } from '../../model/types';
import { isInSidebar, toggleSidebar, type SkeletonInfo } from '../../templates/skeletons';
import { TextField } from '../fields';
import { FormSection, type SectionChrome } from '../FormSection';

interface Props extends SectionChrome {
  doc: CvDocument;
  onChange: (next: CvMeta) => void;
  onAdd: (name: string) => void;
  onRemove: (id: CustomSectionId) => void;
  /** The current template's layout; decides whether sections can move to a sidebar. */
  skeleton: SkeletonInfo;
}

const SPACING_OPTIONS: { value: SectionSpacing; label: string }[] = [
  { value: 'tight', label: 'Tight' },
  { value: 'normal', label: 'Normal' },
  { value: 'roomy', label: 'Roomy' },
];

function withSpacing(s: SectionConfig, spacing: SectionSpacing): SectionConfig {
  const { spacing: _old, ...rest } = s;
  return spacing === 'normal' ? rest : { ...rest, spacing };
}

function AddSection({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('');
  return (
    <form
      className="ui-add-section"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd(name);
        setName('');
      }}
    >
      <input
        type="text"
        aria-label="New section name"
        placeholder="New section name, e.g. Volunteering"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit" className="ui-btn ui-btn-small" disabled={!name.trim()}>
        <Plus size={13} /> Add section
      </button>
    </form>
  );
}

export function LayoutSection({ doc, onChange, onAdd, onRemove, skeleton, ...chrome }: Props) {
  const value = doc.meta;
  const sections = sectionsOf(doc);
  const setSections = (next: CvMeta['sections']) => onChange({ ...value, sections: next });
  const hasSidebar = skeleton.sidebarSections.length > 0;

  return (
    <FormSection id="layout" title="Document & sections" icon={ListOrdered} {...chrome}>
      <TextField
        label="Document title"
        value={value.title}
        hint="Used for the file name and the default PDF name."
        onChange={(title) => onChange({ ...value, title })}
      />
      <h3 className="ui-subhead">Sections</h3>
      <p className="ui-hint">
        Type in a box to rename that heading (or click the heading in the preview). Spacing sets the gap
        between the section's items.
        {hasSidebar && ' Sidebar / Main moves a section between the two columns.'}
      </p>
      <ol className="ui-section-list">
        {sections.map((s, i) => {
          const label = sectionLabel(s.id, doc.custom);
          const id = s.id;
          return (
            <li key={s.id} className={s.visible ? '' : 'is-hidden'}>
              <button
                type="button"
                className="ui-icon-btn"
                aria-pressed={s.visible}
                aria-label={`${s.visible ? 'Hide' : 'Show'} ${label}`}
                title={s.visible ? 'Visible: click to hide' : 'Hidden: click to show'}
                onClick={() => setSections(replaceAt(sections, i, { ...s, visible: !s.visible }))}
              >
                {s.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              <input
                type="text"
                data-field={sectionTitleField(s.id)}
                title="Rename this heading"
                aria-label={`Heading for ${label}`}
                value={s.title ?? ''}
                placeholder={label}
                onChange={(e) => {
                  const next = { ...s, title: optional(e.target.value) };
                  if (next.title === undefined) delete next.title;
                  setSections(replaceAt(sections, i, next));
                }}
              />
              {hasSidebar && (
                <button
                  type="button"
                  className={`ui-btn ui-btn-small ui-column-toggle${isInSidebar(skeleton, s) ? ' is-active' : ''}`}
                  aria-label={`${label}: ${isInSidebar(skeleton, s) ? 'in the sidebar' : 'in the main column'}. Click to move.`}
                  title="Click to move to the other column"
                  onClick={() => setSections(replaceAt(sections, i, toggleSidebar(skeleton, s)))}
                >
                  {isInSidebar(skeleton, s) ? <PanelLeft size={13} /> : <PanelRight size={13} />}
                  {isInSidebar(skeleton, s) ? 'Sidebar' : 'Main'}
                </button>
              )}
              <select
                className="ui-section-spacing"
                aria-label={`Spacing between items in ${label}`}
                title="Spacing between items"
                value={s.spacing ?? 'normal'}
                onChange={(e) => setSections(replaceAt(sections, i, withSpacing(s, e.target.value as SectionSpacing)))}
              >
                {SPACING_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="ui-icon-btn"
                aria-label={`Move ${label} up`}
                disabled={i === 0}
                onClick={() => setSections(moveItem(sections, i, -1))}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                className="ui-icon-btn"
                aria-label={`Move ${label} down`}
                disabled={i === sections.length - 1}
                onClick={() => setSections(moveItem(sections, i, 1))}
              >
                <ArrowDown size={15} />
              </button>
              {isCustomSectionId(id) ? (
                <button
                  type="button"
                  className="ui-icon-btn ui-danger"
                  aria-label={`Remove ${label}`}
                  title="Remove this section"
                  onClick={() => onRemove(id)}
                >
                  <Trash2 size={15} />
                </button>
              ) : (
                // Keeps the columns lined up with the rows that can be removed.
                !!doc.custom?.length && (
                  <span className="ui-icon-btn ui-icon-slot" aria-hidden="true">
                    <Trash2 size={15} />
                  </span>
                )
              )}
            </li>
          );
        })}
      </ol>
      <AddSection onAdd={onAdd} />
    </FormSection>
  );
}
