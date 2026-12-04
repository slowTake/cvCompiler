# cvCompiler data model

A CV is one JSON document, a `CvDocument`. The TypeScript source of truth is
[`src/model/types.ts`](../src/model/types.ts); this page describes the same
schema for people writing or editing files by hand. A complete example ships
in [`data/cv.public.json`](../data/cv.public.json).

All text is plain text. There are no photos, binary data or rich text.

## Top level

| Field        | Type               | Required | Notes                                           |
| ------------ | ------------------ | -------- | ----------------------------------------------- |
| `version`    | `2`                | no       | Schema version. Files with a higher number are rejected. |
| `meta`       | [Meta](#meta)      | no       | Defaults are filled in when missing.            |
| `identity`   | [Identity](#identity) | **yes** | Must contain `name`.                         |
| `skills`     | [SkillGroup](#skillgroup)[] | no | Missing means `[]`.                         |
| `experience` | [Experience](#experience)[] | no |                                             |
| `projects`   | [Project](#project)[]       | no |                                             |
| `education`  | [Education](#education)[]   | no |                                             |
| `languages`  | [Language](#language)[]     | no |                                             |
| `custom`     | [CustomSection](#customsection)[] | no | Sections you added. Omitted when there are none. |
| `versions`   | [Version](#versions)[]      | no | Extra versions of the CV. Omitted when there are none. |

Every list entry has an `id` string. It keeps list editing stable. Files
without ids, or with ids repeated in one list, still load: missing or
repeated ids are replaced with fresh ones.

## Meta

| Field        | Type                 | Notes                                                           |
| ------------ | -------------------- | --------------------------------------------------------------- |
| `title`      | string               | Document title. Used for file names and the default PDF name. Defaults to the person's name. |
| `templateId` | string               | A template id from the registry (see below). Unknown ids fall back to `studio`. |
| `style`      | [StyleOverrides](#styleoverrides) | Optional. A missing field means "use the template default". |
| `sections`   | SectionConfig[]      | Order, visibility, headings and spacing of CV sections.         |
| `excluded`   | string[]             | Optional. Ids of entries (from any list, contacts and links included) this version leaves out. |

### SectionConfig

```json
{ "id": "experience", "visible": true, "title": "Work history", "spacing": "tight" }
```

- `id` is one of `about`, `skills`, `experience`, `projects`, `education`,
  `languages`, or the id of a [custom section](#customsection).
- `visible` defaults to `true`. `title` is an optional custom heading.
- `spacing` is the gap between the section's items: `tight`, `normal` or
  `roomy` (0.4×, 1× and 1.6× the template's entry gap, before Density).
  Omitted means `normal`, and saving leaves it out.
- A bare string such as `"experience"` is accepted as shorthand.
- List order is CV order. Unknown and duplicate ids are dropped. If a file
  lists only some sections, the missing ones are added at the end, hidden.
- On the **sidebar** skeleton, `about`, `skills` and `languages` sit in the
  side column by default; everything else flows in the main column. Set
  `sidebar: true` or `false` on a section to override that. Each column keeps
  the list's order. Other skeletons ignore `sidebar`.

### StyleOverrides

| Field          | Values                                                     | Notes |
| -------------- | ---------------------------------------------------------- | ----- |
| `accent`       | `#rrggbb`                                                  | `#rgb` and upper case are accepted and normalised. Related tints are derived with `color-mix()`. |
| `fontPairing`  | `mono`, `sans`, `serif`, `editorial`, `technical`          | `editorial` = serif headings + sans body; `technical` = mono headings + sans body. System fonts only. |
| `density`      | `compact`, `normal`, `roomy`                               | Spacing only; type size is unchanged. |
| `headerCase`   | `upper`, `normal`                                          | Section headings. |
| `sidebarWidth` | integer, 30–50                                             | Percent of page width. Sidebar skeleton only, but kept on other templates. |
| `typeScale`    | integer, 80–145                                            | Percent. |

Overrides survive template switches. In the editor, setting a control back
to the current template's value removes that override, and "Reset to template"
removes `style` entirely. Invalid values are dropped; out-of-range numbers
are clamped and rounded.

## Versions

One file can hold several versions of a CV. They all share the same content
(`identity` and the entry lists); each has its own [Meta](#meta): template,
style, section order and visibility, and the entries it leaves out
(`excluded`). The top-level `meta` is the original version.

```json
"versions": [
  { "id": "k3x9a", "name": "Consulting", "meta": { "templateId": "classic", "excluded": ["x-1"], "...": "..." } }
]
```

- `meta` is required and read like the top-level `meta`. A version without
  one is dropped, not fatal. `name` defaults to "Version N".
- A new version in the editor is a copy of the version shown at the time.
- Preview and print show only the selected version; `versions` and
  `excluded` never reach them.

## Identity

| Field     | Type                | Required | Notes |
| --------- | ------------------- | -------- | ----- |
| `name`    | string              | **yes**  | May be empty while editing. |
| `role`    | string              | no       | Headline under the name. |
| `about`   | string              | no       | Shown in the About section. Blank lines separate paragraphs. |
| `contact` | ContactItem[]       | no       | |
| `links`   | LinkItem[]          | no       | Extra labelled links shown with the contact details. |

**ContactItem**: `{ id, kind, value, href? }`

- `kind`: `email`, `phone`, `location`, `website`, `linkedin`, `github` or
  `other`. Unknown kinds become `other`. The kind picks the icon and how the
  link is built (`mailto:`, `tel:`, or `https://` for bare domains).
- `value` (required): the text shown.
- `href` (optional): an explicit link target.

**LinkItem**: `{ id, url, label? }`. `url` is required; `label` defaults to the URL.

Only `http:`, `https:`, `mailto:` and `tel:` links are rendered as links.
Anything else, such as `javascript:`, is shown as plain text.

## SkillGroup

`{ id, name, items }`. `name` is required (may be empty); `items` is a list of strings.

## Experience

| Field      | Type     | Required |
| ---------- | -------- | -------- |
| `title`    | string   | **yes**  |
| `org`      | string   | **yes**  |
| `start`    | string   | no       |
| `end`      | string   | no       |
| `location` | string   | no       |
| `description` | string | no (see [Descriptions](#descriptions)) |
| `skills`   | string[] | no ("Skills developed") |

Dates are free text (`"2021"`, `"Mar 2022"`, `"Present"`), so use whatever
format you like. Numbers such as `2021` are accepted and turned into text.

## Project

`{ id, name, role?, start?, end?, url?, description?, tech? }`. `name` is required.

## Descriptions

Projects and experience entries have one `description`: plain text that can
be paragraphs, bullet points, or both, in any order.

- A line starting with `- `, `* ` or `• ` is a bullet point. Consecutive
  bullet lines form one list.
- Any other line is paragraph text. A blank line starts a new paragraph;
  single line breaks inside a paragraph are kept.

```json
"description": "What it is, in a sentence.\n\n- One result\n- Another result\n\nA closing note."
```

In descriptions, `identity.about` and education `details`, `**words**` are
bold, as in Markdown. A `**` without a partner stays as typed.

Version 1 files stored a project `summary` and a `bullets` list on projects
and experience. They still load: the summary becomes the first paragraph and
each bullet becomes a `- ` line. Saving writes the new `description` field and
`version: 2`.

## Education

`{ id, institution, degree?, start?, end?, location?, details? }`. `institution` is required.
When `degree` is set it is the entry's title and the institution is shown under it.

## Language

`{ id, name, level? }`. `name` is required. `level` is free text (`"Native"`, `"C1"`).

## CustomSection

`{ id, name, entries }`, added with **Add section** under Document & sections.
`id` starts with `custom-` (one written without it gets the prefix on load, and
`meta.sections` may use either form) and `name` (required) is the default heading.
`entries` have the same fields as a [Project](#project), with `name` shown as
the title, `role` as the subtitle and `tech` as tags. An entry with only a
description or tags prints without a title line.

Like all content, custom sections are shared by every version; order,
visibility and column are set per version in `meta.sections`.

## Import rules

Import (and Open…) validates the whole file and lists every problem with its
JSON path, for example `experience[2].title is required`. A file is
**rejected** only for broken structure:

- the file is not valid JSON, or the root is not an object;
- `identity` is missing or not an object;
- a list section (`experience`, …) is present but not a list;
- a list entry is not an object, or a required field is missing or not text;
- `version` is newer than this app supports.

Everything else is **lenient**: invalid optional values (a number where a
list is expected, an unknown template, a bad colour, an unknown style key)
are quietly dropped, and the rest of the file loads.

## Templates

`meta.templateId` refers to an entry in
[`src/templates/registry.ts`](../src/templates/registry.ts):

| Skeleton      | Templates |
| ------------- | --------- |
| `sidebar`     | `studio` (default), `slate`, `nocturne`, `fern`, `terracotta`, `cocoa`, `ember`, `volt` |
| `sidebar-right` | `charcoal`, `paper` |
| `single`      | `classic`, `minimal`, `ledger`, `academic`, `swiss`, `centred` |
| `header-band` | `harbor`, `sunrise`, `graphite`, `blueprint`, `console` |
| `timeline`    | `timeline` |
| `split`       | `journal` |
