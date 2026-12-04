import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { sectionTitle } from '../src/model/defaults';
import { normalizeCv, serializeCv } from '../src/model/normalize';
import { addCustomSection, removeCustomSection, sectionsOf } from '../src/model/sections';
import { addVersion, editorView, renderedVersion, toggleIncluded } from '../src/model/versions';
import type { CvDocument, ProjectEntry } from '../src/model/types';
import { CvSection } from '../src/preview/parts';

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

describe('hand-written custom section ids', () => {
  const identity = { name: 'Ada Example' };

  it('adds the prefix and keeps what meta.sections says about the section', () => {
    const { doc, dropped } = load({
      identity,
      custom: [{ id: 'awards', name: 'Awards' }],
      meta: { sections: ['about', { id: 'awards', visible: false, title: 'Prizes' }, 'experience'] },
    });
    expect(dropped).toEqual([]);
    expect(doc.custom![0].id).toBe('custom-awards');
    expect(doc.meta.sections[1]).toEqual({ id: 'custom-awards', visible: false, title: 'Prizes' });
  });

  it('never gives two sections the same id', () => {
    const { doc } = load({
      identity,
      custom: [
        { id: 'x', name: 'Unprefixed' },
        { id: 'custom-x', name: 'Prefixed' },
        { id: 'custom-x', name: 'Repeated' },
      ],
      meta: { sections: ['custom-x', 'x'] },
    });
    const ids = doc.custom!.map((c) => c.id);
    expect(new Set(ids).size).toBe(3);
    expect(ids[1]).toBe('custom-x');
    expect(doc.meta.sections.slice(0, 2).map((s) => s.id)).toEqual(['custom-x', ids[0]]);
  });

  it('does not let a custom id take over a built-in section', () => {
    const { doc } = load({ identity, custom: [{ id: 'skills', name: 'More' }], meta: { sections: ['skills'] } });
    expect(doc.meta.sections[0].id).toBe('skills');
    expect(doc.custom![0].id).toBe('custom-skills');
  });
});

describe('custom entries without a title', () => {
  const render = (entry: Omit<ProjectEntry, 'id' | 'name'> & { name?: string }) => {
    const added = addCustomSection(base(), 'Awards');
    added.doc.custom![0].entries = [{ id: 'a1', name: '', ...entry }];
    const config = sectionsOf(added.doc).at(-1)!;
    return renderToStaticMarkup(createElement(CvSection, { config, doc: added.doc }));
  };

  it('uses the subtitle as the title', () => {
    const html = render({ role: 'Issuer' });
    expect(html).toMatch(/<h3[^>]*>Issuer<\/h3>/);
    expect(html).not.toContain('cv-entry-org');
  });

  it('shows a lone URL as a link', () => {
    expect(render({ url: 'https://example.com' })).toMatch(/<a[^>]*>https:\/\/example\.com<\/a>/);
  });

  it('prints a description alone without a title line', () => {
    expect(render({ description: 'Just text' })).not.toContain('cv-entry-head');
  });
});
