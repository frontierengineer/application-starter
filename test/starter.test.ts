import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import type { ActionContext, Contributions, Failure, MethodCallContext, OpenRequest, PanelContext } from '../../application';
import { registration as host } from '../host.ts';
import { registration as surface } from '../surface.ts';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const contributions = JSON.parse(read('contributions.json')) as Contributions;
const words = (JSON.parse(read('translations.json')) as { en: Record<string, string> }).en;

// As much of Frontier as Starter uses: a store of text, the words of translations.json, and a deck to open a panel in.
function frontier(deck: 'a target' | 'no target' = 'a target') {
  const kept = new Map<string, string>();
  const opened: [string, OpenRequest][] = [];
  const context = {
    store: {
      getString: async (key: string) => ({ ok: true, value: kept.get(key) ?? null }),
      putString: async ({ key, value }: { key: string; value: string }) => { kept.set(key, value); return { ok: true, value: undefined }; },
    },
    translate: (token: string) => words[token] ?? `no words for ${token}`,
    panels: {
      open: async (panelId: string, request: OpenRequest) => {
        if (deck === 'no target') return { ok: false, unavailable: true, message: 'This deck has no target.' };
        opened.push([panelId, request]);
        return { ok: true, value: { instanceId: 'panel-1', targetId: 'target-1', created: true } };
      },
    },
  };
  return { opened, method: context as unknown as MethodCallContext, action: context as unknown as ActionContext };
}

test('what contributions.json declares is what the bundles register', () => {
  const ids = (list: readonly { id: string }[] | undefined) => (list ?? []).map(({ id }) => id);
  assert.deepEqual(ids(contributions.surface?.panels), Object.keys(surface.panels));
  assert.deepEqual(ids(contributions.surface?.actions), Object.keys(surface.actions));
  assert.deepEqual(ids(contributions.host?.methods), Object.keys(host.methods));
  assert.equal(contributions.id, 'github.com/frontierengineer/application-starter');
});

test('the greeting is the first one until Say hello is run, and the new one from then on', async () => {
  const { method, action, opened } = frontier();
  assert.deepEqual(await host.methods.greeting.call(method), { text: 'Hello from Starter.' });
  assert.equal(await surface.actions['say-hello'].run(action), undefined);
  assert.deepEqual(await host.methods.greeting.call(method), { text: 'Hello again from Starter.' });
  assert.deepEqual(opened, [['main', { key: 'greeting' }]]);
});

test('Say hello keeps the greeting where the deck has no target to open the panel in', async () => {
  const { method, action } = frontier('no target');
  assert.equal(await surface.actions['say-hello'].run(action), undefined);
  assert.deepEqual(await host.methods.greeting.call(method), { text: 'Hello again from Starter.' });
});

test('the panel asks again while the host part is starting, and shows a new greeting as soon as it is kept', async () => {
  const heading = { textContent: '' };
  Object.assign(globalThis, { document: { createElement: () => heading, body: { style: {}, append: () => undefined } } });
  const answers: unknown[] = [{ ok: false, unavailable: true, message: 'Starter is not ready.' }, { ok: true, value: { text: 'Hello.' } }, { ok: true, value: { text: 'Hello again.' } }];
  let changed = (): void => undefined;
  const context = {
    applicationId: contributions.id,
    methods: { call: async () => answers.shift() },
    store: { watch: (_key: string, heard: () => void) => { changed = heard; return { unsubscribe() {} }; } },
  } as unknown as PanelContext;
  await surface.panels.main.mount(context);
  assert.equal(heading.textContent, 'Starter is not ready.');
  await new Promise((resolve) => setTimeout(resolve, 1_100));
  assert.equal(heading.textContent, 'Hello.');
  changed();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(heading.textContent, 'Hello again.');
});

test('a watch lost as a connection dropped is opened again two seconds on, and the greeting kept meanwhile is shown; one lost for good is left', async () => {
  const heading = { textContent: '' };
  Object.assign(globalThis, { document: { createElement: () => heading, body: { style: {}, append: () => undefined } } });
  const answers: unknown[] = [{ ok: true, value: { text: 'Hello.' } }, { ok: true, value: { text: 'Hello again.' } }];
  const lost: ((failure: Failure) => void)[] = [];
  const context = {
    applicationId: contributions.id,
    methods: { call: async () => answers.shift() },
    store: { watch: () => ({ unsubscribe() {}, onLost: (handler: (failure: Failure) => void) => { lost.push(handler); } }) },
  } as unknown as PanelContext;
  await surface.panels.main.mount(context);
  assert.deepEqual([heading.textContent, lost.length], ['Hello.', 1]);
  lost[0]?.({ ok: false, message: 'The connection dropped.', retriable: true });
  await new Promise((resolve) => setTimeout(resolve, 2_100));
  assert.deepEqual([heading.textContent, lost.length], ['Hello again.', 2]);
  lost[1]?.({ ok: false, message: 'The key is not one.', retriable: false });
  await new Promise((resolve) => setTimeout(resolve, 2_100));
  assert.equal(lost.length, 2);
});

test('it is ready to take calls as soon as it is installed', async () => {
  assert.deepEqual(await host.setupCheck.check(), { ready: true });
});

test('package.json has its lock beside it, which Frontier needs to install an Application', () => {
  assert.ok(existsSync(new URL('../package-lock.json', import.meta.url)));
});
