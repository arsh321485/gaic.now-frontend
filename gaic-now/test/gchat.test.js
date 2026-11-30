import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { toChatMessage, formMessage, answersFromInputs, toChatHtml } from '../src/gchat/render.js';
import { verifyChatToken, createGoogleChatApp } from '../src/gchat/app.js';
import { MemoryStore } from '../src/core/store.js';
import { setupForm } from '../src/core/onboarding.js';

test('Google Chat: neutral card -> cardsV2 with header, text and action buttons', () => {
  const m = toChatMessage({ text: 'Hi', blocks: [
    { type: 'header', text: '🏠 Home' }, { type: 'section', text: 'Hello <@users/1> **bold**' },
    { type: 'divider' }, { type: 'actions', buttons: [{ label: 'Report', command: 'report', style: 'primary' }, { label: 'Open', url: 'https://x.test' }] },
  ] }, { names: { 'users/1': 'Dana' } });
  const card = m.cardsV2[0].card;
  assert.equal(card.header.title, '🏠 Home');
  assert.match(card.sections[0].widgets[0].textParagraph.text, /<b>Dana<\/b>.*<b>bold<\/b>/);
  const btns = card.sections[1].widgets[0].buttonList.buttons;
  assert.deepEqual(btns[0].onClick.action, { function: 'gaic_cmd', parameters: [{ key: 'cmd', value: 'report' }] });
  assert.equal(btns[1].onClick.openLink.url, 'https://x.test');
  assert.equal(toChatHtml('<script>'), '&lt;script&gt;');
});

test('Google Chat: forms become inline inputs and answers come back typed', () => {
  const spec = setupForm({ name: 'Acme', settings: { regions: ['eu', 'uk'] }, members: {} }, 'setup-people');
  const m = formMessage(spec);
  const widgets = m.cardsV2[0].card.sections[0].widgets;
  assert.ok(widgets.some((w) => w.selectionInput?.platformDataSource?.commonDataSource === 'USER'));
  const submit = widgets.at(-1).buttonList.buttons[0].onClick.action;
  assert.equal(submit.function, 'gaic_form');
  const a = answersFromInputs({ compliance: { stringInputs: { value: ['users/2', 'users/3'] } }, defaultRole: { stringInputs: { value: ['viewer'] } } }, spec);
  assert.deepEqual(a.compliance, ['users/2', 'users/3']);
  assert.equal(a.defaultRole, 'viewer');
});

test('Google Chat: verifies Chat-signed tokens and rejects others', async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const sign = (payload) => {
    const h = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'k1' })).toString('base64url');
    const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `Bearer ${h}.${p}.${crypto.createSign('RSA-SHA256').update(`${h}.${p}`).sign(privateKey, 'base64url')}`;
  };
  const certs = { k1: publicKey.export({ type: 'spki', format: 'pem' }) };
  const exp = Date.now() / 1000 + 300;
  assert.equal(await verifyChatToken(sign({ iss: 'chat@system.gserviceaccount.com', aud: '123', exp }), '123', { certs }), true);
  assert.equal(await verifyChatToken(sign({ iss: 'evil@example.com', aud: '123', exp }), '123', { certs }), false);
  assert.equal(await verifyChatToken(sign({ iss: 'chat@system.gserviceaccount.com', aud: '999', exp }), '123', { certs }), false);
});

test('Google Chat: install DM gets the setup card; buttons open inline forms', async () => {
  const app = createGoogleChatApp({ store: new MemoryStore() });
  const base = { user: { name: 'users/1', displayName: 'Dana', domainId: 'C01' }, space: { name: 'spaces/dm1', type: 'DM' } };
  const added = await app.onEvent({ ...base, type: 'ADDED_TO_SPACE' });
  assert.match(added.cardsV2[0].card.header.title, /installed/);
  const form = await app.onEvent({ ...base, type: 'CARD_CLICKED', common: { invokedFunction: 'gaic_cmd', parameters: { cmd: 'setup' } } });
  assert.ok(form.cardsV2[0].card.sections[0].widgets.some((w) => w.textInput?.name === 'orgName'));
  const next = await app.onEvent({ ...base, type: 'CARD_CLICKED', common: { invokedFunction: 'gaic_form', parameters: { formId: 'setup-org', meta: '{}' }, formInputs: { orgName: { stringInputs: { value: ['Acme'] } }, sector: { stringInputs: { value: ['technology'] } }, size: { stringInputs: { value: ['sm'] } }, hq: { stringInputs: { value: ['eu'] } }, regions: { stringInputs: { value: ['eu'] } } } } });
  assert.equal(next.actionResponse.type, 'UPDATE_MESSAGE');
  assert.match(next.text, /2 of 2/);
});
