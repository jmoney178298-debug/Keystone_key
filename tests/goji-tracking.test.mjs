import assert from "node:assert";
import fs from "node:fs";

const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const count = (haystack, needle) => haystack.split(needle).length - 1;
const expected = `<!-- Goji Website visitors -->
<!-- Cookie banner: to track only after consent, uncomment the next line and call window.GojiberryVisitors.init() from your banner's "Accept" handler. -->
<!-- <script>window.GojiberryVisitors=window.GojiberryVisitors||{init:function(){window.GojiberryVisitors.initCalled=true}};</script> -->
<script async src="https://visitor.wv.gojiberry.ai/wv.js?uid=88147&aid=51017"></script>`;
const scriptUrl = "https://visitor.wv.gojiberry.ai/wv.js?uid=88147&aid=51017";

const analytics = read("analytics.ts");
const index = read("index.html");
const app = read("app.html");
const houseFunnels = read("house-funnels.ts");
const meo = read("meo.ts");
const keystone = read("keystone.ts");

assert.equal(count(analytics, expected), 1, "shared Javarez snippet must be exact and defined once");
assert.match(analytics, /export function withGojiVisitorSnippet/, "stored public funnels need duplicate-safe injection");
assert.match(keystone, /return c\.html\(withGojiVisitorSnippet\(f\.html\)\)/, "public /f/:slug pages must load Goji once");
assert.equal(count(index, expected), 1, "landing page must contain the exact snippet once");
assert.ok(index.includes(`${expected}</head>`), "landing snippet must sit immediately before </head>");
assert.equal(count(app, scriptUrl), 0, "authenticated app must not load visitor tracking");

for (const [name, source, insertions] of [
  ["house-funnels.ts", houseFunnels, 1],
  ["meo.ts", meo, 1],
  ["keystone.ts", keystone, 2],
]) {
  assert.ok(source.includes('from "./analytics"'), `${name} must import the shared snippet`);
  assert.equal(count(source, "${GOJI_VISITOR_SNIPPET}</head>"), insertions, `${name} public template insertion count`);
  assert.equal(count(source, scriptUrl), 0, `${name} must not duplicate the script URL`);
}

console.log("PASS Javarez Goji tracking");
