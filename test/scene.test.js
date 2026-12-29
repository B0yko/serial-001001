'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const source = name => readFileSync(join(__dirname, '..', name), 'utf8');
const program = new vm.Script(source('scene.js'));
const ref = 'a'.repeat(32);
const pages = 'https://example.github.io/card/';
const card = pages + '#' + ref;

// Use real event listeners, but no browser, network access or wall-clock waits.
function setup(url = card, reduced = true) {
  function target() {
    const listeners = new Map();
    const attrs = new Map();
    return {
      hidden: true,
      addEventListener(name, fn) { listeners.set(name, fn); },
      fire(name, fields = {}) {
        let prevented = false;
        listeners.get(name)({target: this, detail: 0, ...fields, preventDefault() { prevented = true; }});
        return !prevented;
      },
      setAttribute(key, value) { attrs.set(key, value); },
      getAttribute(key) { return attrs.get(key) ?? null; },
      removeAttribute(key) { attrs.delete(key); },
      contains(node) { return node === this; },
      focus() { document.activeElement = this; }
    };
  }
  const strike = target(), link = target(), greeting = target(), status = target();
  const selectors = {'#strike': strike, '#download': link, '.greeting': greeting, '#status': status};
  const dataset = {state: 'ready', step: '0'};
  const document = Object.assign(target(), {
    body: {dataset},
    querySelector: key => selectors[key],
    elementFromPoint: () => link
  });
  const window = target();
  const motion = Object.assign(target(), {matches: reduced});
  const location = new URL(url);
  let now = 0, timer;
  program.runInNewContext({
    window, document, location, matchMedia: () => motion, performance: {now: () => now},
    setTimeout(fn, ms) { timer = {fn, at: now + ms}; return timer; },
    clearTimeout() { timer = undefined; }
  });
  function advance(ms) {
    now += ms;
    if (timer && timer.at <= now) timer.fn();
  }
  function knock() { strike.fire('click'); }
  function open() { knock(); knock(); knock(); }
  function press() { document.fire('pointerdown', {target: link, isPrimary: true, button: 0}); }
  return {strike, link, greeting, document, dataset, motion, window, location, advance, open, press};
}

test('demo keeps the box without a link, including a plain file checkout', () => {
  for (const url of [pages, 'file:///tmp/index.html']) {
    const s = setup(url);
    s.open();
    assert.equal(s.dataset.state, 'open');
    assert.equal(s.link.hidden, true);
    assert.equal(s.link.getAttribute('href'), null);
    assert.equal(s.document.activeElement, s.greeting);
    assert.ok(!('gift' in s.dataset));
  }
  assert.match(source('scene.css'), /\[data-gift\] #flight > :not\(\.radiance\) \{display:none\}/);
});

test('three distinct taps, animation delay and disabled strike', () => {
  const s = setup(card, false);
  const tap = () => s.strike.fire('click', {detail: 1});
  tap(); s.advance(299); tap();
  assert.equal(s.dataset.step, '1');
  s.advance(1); tap(); s.advance(300); tap(); tap();
  assert.equal(s.dataset.step, '3');
  assert.equal(s.strike.disabled, true);
  s.advance(959);
  assert.equal(s.dataset.state, 'shattering');
  assert.equal(s.link.getAttribute('href'), null);
  s.advance(1);
  assert.equal(s.dataset.state, 'open');
  assert.equal(s.document.activeElement, s.link);
  assert.equal(s.link.getAttribute('href'), 'https://gist.githubusercontent.com/example/' + ref + '/raw/agent-core-harness.zip');
});

test('switching to reduced motion during the break finishes once', () => {
  const s = setup(card, false);
  s.open();
  s.motion.matches = true;
  s.motion.fire('change');
  assert.equal(s.dataset.state, 'open');
  s.advance(500); s.press(); s.advance(500);
  assert.ok(s.link.fire('click', {detail: 1}));
});

test('new pointer press must land on the gift after a quiet interval', () => {
  const s = setup();
  s.open();
  const click = () => s.link.fire('click', {detail: 1});
  assert.equal(click(), false);
  s.advance(499); s.press(); assert.equal(click(), false);
  s.advance(500); s.press(); s.document.fire('pointercancel'); assert.equal(click(), false);
  s.advance(500);
  s.document.fire('pointerdown', {target: s.strike, isPrimary: true, button: 0});
  assert.equal(click(), false);
  s.advance(500); s.press(); assert.equal(click(), true);
  assert.equal(click(), false);
});

test('keyboard activation works but a held key cannot transfer to the link', () => {
  const s = setup();
  for (const key of ['Enter', ' ']) {
    assert.equal(s.document.fire('keydown', {target: s.strike, key, repeat: true}), false);
  }
  s.open();
  assert.equal(s.document.fire('keydown', {target: s.link, key: 'Enter', repeat: true}), false);
  assert.ok(s.link.fire('click'));
});

test('wrong scheme, host, port or fragment never enables an archive', () => {
  for (const url of [card.replace('https:', 'http:'), card.replace('.io/', '.io.example.org/'),
    card.replace('.io/', '.io:1234/'), card.slice(0, -1), card + '0', card + '/', pages + '#local']) {
    const s = setup(url);
    s.open();
    assert.equal(s.link.getAttribute('href'), null, url);
    assert.equal(s.link.fire('click'), false);
  }
});

test('local archive is opt-in and never uses an external host', () => {
  const s = setup('file:///tmp/index.html#local');
  s.open();
  assert.equal(s.link.getAttribute('href'), './agent-core-harness.zip');
});

test('fragment navigation invalidates a stale download even before hashchange', () => {
  const s = setup();
  s.open();
  s.location.hash = '';
  assert.equal(s.link.fire('click'), false);
  s.window.fire('hashchange');
  assert.equal(s.link.hidden, true);
  assert.equal(s.link.getAttribute('href'), null);
  s.location.hash = '#' + ref;
  s.window.fire('hashchange');
  assert.equal(s.link.hidden, false);
});

test('static document has no gift URL and ships both runtime assets', () => {
  const html = source('index.html');
  assert.doesNotMatch(html, /<a id="download"[^>]*href=|[0-9a-f]{32}/i);
  assert.match(html, /name="referrer" content="no-referrer"/);
  assert.match(html, /name="robots" content="noindex,nofollow,noarchive"/);
  for (const asset of ['scene.css', 'scene.js']) assert.ok(html.includes('./' + asset) && source(asset));
});
