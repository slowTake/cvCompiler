import { describe, expect, it } from 'vitest';
import { sectionTitle } from '../src/model/defaults';
import { normalizeCv, serializeCv } from '../src/model/normalize';
import { addCustomSection, removeCustomSection, sectionsOf } from '../src/model/sections';
import { addVersion, editorView, renderedVersion, toggleIncluded } from '../src/model/versions';
import type { CvDocument } from '../src/model/types';

function load(input: unknown) {
  const result = normalizeCv(input);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result;
}

const base = (): CvDocument => load({ identity: { name: 'Ada Example' } }).doc;

describe('custom sections', () => {
  it('adds a named, visible section at the end', () => {
    const { doc, id } = addCustomSection(base(), '  Volunteering ');
    const last = sectionsOf(doc).at(-1)!;
    expect(last).toEqual({ id, visible: true });
    expect(sectionTitle(last, doc.custom)).toBe('Volunteering');
  });

  it('survives saving and loading, entries and versions included', () => {
    const added = addCustomSection(addVersion(base(), 'original').doc, 'Awards');
    added.doc.custom![0].entries = [{ id: 'a1', name: 'Prize' }];
    const { doc, dropped } = load(JSON.parse(serializeCv(added.doc)));
    expect(dropped).toEqual([]);
    expect(doc.custom).toEqual(added.doc.custom);
    // The other version never listed it; it still gets it.
    expect(doc.versions![0].meta.sections.at(-1)).toEqual({ id: added.id, visible: true });
  });

  it('reaches every version and honours what a version leaves out', () => {
    const version = addVersion(base(), 'original');
    const added = addCustomSection(version.doc, 'Awards');
    added.doc.custom![0].entries = [{ id: 'a1', name: 'Prize' }];
    expect(sectionsOf(editorView(added.doc, version.id)).map((s) => s.id)).toContain(added.id);
    const left = toggleIncluded(added.doc, version.id, 'a1');
    expect(renderedVersion(left, version.id).custom![0].entries).toEqual([]);
    expect(renderedVersion(left, 'original').custom![0].entries).toHaveLength(1);
  });

  it('removes a section and puts it back where it was', () => {
    const first = addCustomSection(base(), 'Awards');
    const second = addCustomSection(first.doc, 'Talks');
    const { doc, restore } = removeCustomSection(second.doc, first.id);
    expect(doc.custom!.map((c) => c.name)).toEqual(['Talks']);
    expect(sectionsOf(doc).map((s) => s.id)).not.toContain(first.id);
    expect(restore(doc)).toEqual(second.doc);
  });

  it('leaves no trace once the last one is removed, even in other versions', () => {
    const added = addCustomSection(base(), 'Awards');
    const copied = addVersion(added.doc, 'original').doc;
    const { doc } = removeCustomSection(copied, added.id);
    expect('custom' in doc).toBe(false);
    const loaded = load(JSON.parse(serializeCv(doc)));
    expect(loaded.dropped).toEqual([]);
    expect(loaded.doc.versions![0].meta.sections.map((s) => s.id)).not.toContain(added.id);
  });
});
