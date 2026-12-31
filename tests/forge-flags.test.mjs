import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const h=fs.readFileSync(new URL('../house-funnels.ts',import.meta.url),'utf8');
const i=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('forge flags',()=>{assert.match(h,/25 free messages a day/);assert.doesNotMatch(h,/10 free messages/);assert.match(h,/not a payment card today/i);assert.match(i,/og:title/);assert.match(i,/twitter:card/);});
