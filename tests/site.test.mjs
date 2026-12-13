import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../script.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const scene = readFileSync(new URL('../src/scene.js', import.meta.url), 'utf8');

test('one h1', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('title and description lengths', () => {
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  assert.ok(title.length >= 30 && title.length <= 60, `title ${title.length}`);
  const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(desc.length >= 120 && desc.length <= 160, `description ${desc.length}`);
});

test('canonical matches og:url', () => {
  const canon = html.match(/rel="canonical" href="([^"]+)"/)[1];
  const og = html.match(/property="og:url" content="([^"]+)"/)[1];
  assert.equal(canon, og);
});

test('every img has alt, width and height', () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.match(tag, /\salt="/, tag);
    assert.match(tag, /\swidth="\d+"/, tag);
    assert.match(tag, /\sheight="\d+"/, tag);
  }
});

test('every local asset path exists', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:?]+)(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((p) => !p.startsWith('//'));
  for (const p of refs) assert.ok(existsSync(new URL('../' + p, import.meta.url)), p);
  for (const m of css.matchAll(/url\("([^"]+)"\)/g)) assert.ok(existsSync(new URL('../' + m[1], import.meta.url)), m[1]);
  assert.ok(existsSync(new URL('../assets/js/scene.js', import.meta.url)), 'bundled scene');
});

test('no placeholder or invented-contact patterns', () => {
  for (const src of [html, js]) {
    assert.doesNotMatch(src, /TODO|lorem|\[X\]/i);
  }
  const phones = [...html.matchAll(/\+94[\d ]{9,}/g)].map((m) => m[0].trim());
  for (const p of phones) assert.equal(p, '+94 76 365 1998');
  const emails = [...(html + js).matchAll(/[\w.-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]);
  for (const e of emails) assert.equal(e, 'info@compassdigital.space');
  assert.match(js, /whatsapp: '94763651998'/);
});

test('says it is a concept', () => {
  assert.match(html, /fictional/i);
  assert.match(html, /Compass Digital/);
  assert.match(html, /medical advice/i);
});

test('JSON-LD parses and has no address, rating or price', () => {
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(ld);
  const s = JSON.stringify(data);
  assert.doesNotMatch(s, /address|aggregateRating|review|price|telephone/i);
});

test('3D starts only after every constant it uses is declared', () => {
  const startAt = js.lastIndexOf('start3D();');
  assert.ok(startAt > 0);
  const consts = [...js.matchAll(/^const (\w+)/gm)];
  for (const m of consts) assert.ok(m.index < startAt, `const ${m[1]} declared after start`);
  assert.ok(js.trimEnd().endsWith('start3D();'), 'start call is the last line');
});

test('scene module exports createScene', () => {
  assert.match(scene, /export function createScene/);
});
