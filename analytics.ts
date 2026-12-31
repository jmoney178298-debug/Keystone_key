/** Goji website visitor tracking for Javarez-owned public pages. */
export const GOJI_VISITOR_SNIPPET = `<!-- Goji Website visitors -->
<!-- Cookie banner: to track only after consent, uncomment the next line and call window.GojiberryVisitors.init() from your banner's "Accept" handler. -->
<!-- <script>window.GojiberryVisitors=window.GojiberryVisitors||{init:function(){window.GojiberryVisitors.initCalled=true}};</script> -->
<script async src="https://visitor.wv.gojiberry.ai/wv.js?uid=88147&aid=51017"></script>`;

/** Add tracking to stored public funnel HTML without duplicating it. */
export function withGojiVisitorSnippet(html: string): string {
  if (html.includes("https://visitor.wv.gojiberry.ai/wv.js?uid=88147&aid=51017")) return html;
  return html.replace(/<\/head\s*>/i, `${GOJI_VISITOR_SNIPPET}</head>`);
}
