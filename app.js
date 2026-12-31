import { DateTime } from 'luxon';
import { esc, form, goButton, heading, hero, link, pill, Problem, rows, text } from './ui.js';

const statuses = { draft: 'Draft', review: 'In review', approved: 'Approved', scheduled: 'Scheduled' };

function seed() {
  const zones = [
    { id: 'America/Los_Angeles', label: 'Los Angeles (Pacific)' },
    { id: 'America/New_York', label: 'New York (Eastern)' },
    { id: 'Europe/London', label: 'London' },
  ];
  return {
    pack: 'standard', zones,
    initial: { role: 'writer', nextId: 103, stories: [
      { id: 'PR-101', title: 'A night on the coast', category: 'Field Notes', copy: 'We arrived just as the tide turned. By dusk the beach was quiet.', status: 'draft' },
      { id: 'PR-102', title: 'The February reading list', category: 'Culture', copy: 'Three short books for a long winter weekend.', status: 'approved' },
    ] },
  };
}

function account(state, path) {
  const editor = state.role === 'editor';
  return `<div class="account"><span>Viewing as ${state.role}</span>
  ${form('switch', path, goButton(editor ? 'Switch to writer' : 'Switch to editor', 'secondary'), 'inline')}</div>`;
}

function localTime(story) {
  return DateTime.fromISO(story.publishAt, { zone: story.zone, locale: 'en-US' }).toFormat('ccc, LLL d, yyyy · h:mm a ZZZZ');
}

function utcTime(story) {
  return DateTime.fromISO(story.publishAt, { zone: 'UTC', locale: 'en-US' }).toFormat("ccc, LLL d · HH:mm 'UTC'");
}

function storyForm(story, path, fields) {
  const value = key => esc(fields?.get(key) ?? story?.[key] ?? '');
  return form(story ? 'edit' : 'create', path, `
    ${story ? `<input type="hidden" name="id" value="${story.id}">` : ''}
    <label>Story title<input name="title" required maxlength="100" value="${value('title')}"></label>
    <label>Section<select name="category">${['Field Notes', 'Culture', 'Dispatches'].map(section => `<option ${value('category') === section ? 'selected' : ''}>${section}</option>`).join('')}</select></label>
    <label>Draft copy<textarea name="copy" maxlength="1000" required>${value('copy')}</textarea></label>
    ${goButton(story ? 'Save draft changes' : 'Save draft')}`);
}

function view({ path, state, fixtures, fields }) {
  const editor = state.role === 'editor';
  if (path === '/') {
    const visible = editor ? state.stories.filter(story => story.status !== 'draft') : state.stories;
    return { title: 'Story desk', html: hero({
      title: 'From draft to deadline.',
      lead: 'Review stories and schedule them in the publication’s time zone.',
      action: editor ? link('/calendar', 'Publishing calendar', 'button') : link('/stories/new', 'Write a story', 'button'),
      detail: `<strong>${state.stories.filter(story => story.status === 'scheduled').length} scheduled</strong><small>Publishing calendar</small>`,
    }) + `<section class="section"><h2>${editor ? 'Editorial queue' : 'My stories'}</h2><div class="stack">${visible.map(story => `
      <article class="panel row"><div><h3>${esc(story.title)}</h3><p>${esc(story.category)}</p></div>
      ${pill(statuses[story.status])}${link('/stories/' + story.id, 'Open ' + story.title)}</article>`).join('')}</div></section>` };
  }

  if (path === '/calendar') {
    const stories = state.stories.filter(story => story.status === 'scheduled')
      .sort((first, second) => first.publishAt.localeCompare(second.publishAt));
    return { title: 'Publishing calendar', html: heading('Publishing calendar', 'Each story is shown in its selected publication time zone.', link('/', 'Story desk')) +
      (stories.length ? `<div class="stack">${stories.map(story => `<article class="panel row calendar-entry"><div><h2>${esc(story.title)}</h2>
      <p><time datetime="${esc(story.publishAt)}">${esc(localTime(story))}</time></p>
      <p class="meta">${esc(utcTime(story))}</p></div>${pill('Scheduled')}
      ${link('/stories/' + story.id, 'Open ' + story.title)}</article>`).join('')}</div>` : '<p class="empty">No stories scheduled yet.</p>') };
  }

  if (path === '/stories/new' && !editor) return { title: 'New story', html: heading('New story', 'Save a draft before submitting it to an editor.', link('/', 'Story desk')) +
    `<section class="panel">${storyForm(null, path, fields)}</section>` };

  const story = state.stories.find(entry => path === '/stories/' + entry.id);
  if (!story || (editor && story.status === 'draft')) return;
  const id = `<input type="hidden" name="id" value="${story.id}">`;
  let controls = '';
  if (!editor && story.status === 'draft') {
    controls = `<section class="panel"><h2>Edit draft</h2>${storyForm(story, path, fields)}
      ${form('submit', path, id + goButton('Submit for review', 'secondary'), 'section')}</section>`;
  } else if (editor && story.status === 'review') {
    controls = `<section class="panel"><h2>Editorial review</h2><p>Approval makes the story eligible for the publication calendar.</p>
      ${form('approve', path, id + goButton('Approve story'), 'section')}</section>`;
  } else if (editor && story.status === 'approved') {
    controls = `<section class="panel"><h2>Schedule publication</h2>${form('schedule', path, `${id}
      <label>Publish date<input name="date" type="date" value="${esc(fields?.get('date') ?? '2027-02-18')}" required></label>
      <label>Publish time<input name="time" type="time" value="${esc(fields?.get('time') ?? '09:00')}" required></label>
      <label>Publication time zone<select name="zone">${fixtures.zones.map(zone => `<option value="${zone.id}" ${fields?.get('zone') === zone.id ? 'selected' : ''}>${esc(zone.label)}</option>`).join('')}</select></label>
      ${goButton('Schedule story')}`)}</section>`;
  }
  return { title: story.title, html: heading(story.title, story.category + ' · ' + story.id, link('/', 'Story desk')) +
    `<div class="layout"><section class="panel"><div class="row"><h2>Story details</h2>${pill(statuses[story.status])}</div>
    <p class="draft-copy">${esc(story.copy)}</p>${story.publishAt ? rows([['Publication time', localTime(story)]]) + link('/calendar', 'View publishing calendar') : ''}
    </section>${controls}</div>` };
}

function input(fields) {
  const category = fields.get('category');
  if (!['Field Notes', 'Culture', 'Dispatches'].includes(category)) throw new Problem('Choose a story section.');
  return { title: text(fields, 'title', 'a story title', 100), copy: text(fields, 'copy', 'draft copy', 1000), category };
}

function parsePublication(fields, fixtures) {
  const zone = fixtures.zones.find(entry => entry.id === fields.get('zone'));
  const date = fields.get('date') ?? '';
  const time = fields.get('time') ?? '';
  if (!zone || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Problem('Choose a valid date, time, and publication time zone.');
  }
  const local = DateTime.fromISO(date + 'T' + time, { zone: zone.id });
  if (!local.isValid || local.toFormat('yyyy-MM-dd HH:mm') !== date + ' ' + time) {
    throw new Problem('That time is unavailable in this time zone.');
  }
  return { publishAt: local.toUTC().toISO(), zone: zone.id };
}

function act({ action, state, fixtures, fields }) {
  if (action === 'switch') {
    state.role = state.role === 'writer' ? 'editor' : 'writer';
    const path = fields.get('_return');
    const story = state.stories.find(entry => path === '/stories/' + entry.id);
    return story && (state.role === 'writer' || story.status !== 'draft') ? path : '/';
  }
  const writer = state.role === 'writer';
  if (action === 'create' && writer) {
    const id = 'PR-' + state.nextId++;
    state.stories.unshift({ ...input(fields), id, status: 'draft' });
    return '/stories/' + id;
  }
  const story = state.stories.find(entry => entry.id === fields.get('id'));
  if (!story) throw new Problem('This story is unavailable.', 404);
  if (action === 'edit' && writer && story.status === 'draft') Object.assign(story, input(fields));
  else if (action === 'submit' && writer && story.status === 'draft') story.status = 'review';
  else if (action === 'approve' && !writer && story.status === 'review') story.status = 'approved';
  else if (action === 'schedule' && !writer && story.status === 'approved') {
    Object.assign(story, parsePublication(fields, fixtures), { status: 'scheduled' });
  } else throw new Problem('This action is unavailable for the current role and status.', 409);
  return '/stories/' + story.id;
}

export const app = {
  slug: 'pressroom-calendar', name: 'Pressroom Calendar', mark: 'PR', port: 3104, fixtureVersion: 1,
  setupHelp: 'Run npm ci, then npm run setup from the repository root.',
  nav: [['/', 'Story desk'], ['/calendar', 'Calendar']], account, seed, view, act,
};
