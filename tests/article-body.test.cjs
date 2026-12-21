const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./load-ts.cjs");

const { ArticleBody } = load("components/ArticleBody.tsx");
const { ASSETS } = load("lib/assets.ts");
const body = (markdown) => renderToStaticMarkup(createElement(ArticleBody, { markdown })).replace(/^<div class="prose">(.*)<\/div>$/s, "$1");
const list = (tag, ...items) => `<${tag}>${items.map((item) => `<li><span>${item}</span></li>`).join("")}</${tag}>`;

test("article sections render as h3 and other lines as paragraphs", () => {
  assert.equal(body("## The thesis\nFirst line.\nSecond line."), "<h3>The thesis</h3><p>First line.</p><p>Second line.</p>");
});

test("bold and italic render inside paragraphs, headings and lists", () => {
  assert.equal(body("A **strong** and *subtle* case"), "<p>A <strong>strong</strong> and <em>subtle</em> case</p>");
  assert.equal(body("## Why **now**"), "<h3>Why <strong>now</strong></h3>");
  assert.equal(body("- **Lead:** text"), list("ul", "<strong>Lead:</strong> text"));
});

test("unmatched asterisks stay as text", () => {
  assert.equal(body("2 * 3"), "<p>2 * 3</p>");
  assert.equal(body("An **open marker"), "<p>An **open marker</p>");
});

test("consecutive items share one list, and a new list kind starts a new list", () => {
  assert.equal(body("- one\n- two\n1. first\n2. second"), list("ul", "one", "two") + list("ol", "first", "second"));
});

test("a blank line, heading or paragraph ends a list", () => {
  assert.equal(body("- one\n\n- two"), list("ul", "one") + list("ul", "two"));
  assert.equal(body("- one\n## Next"), list("ul", "one") + "<h3>Next</h3>");
  assert.equal(body("1. one\nAfter"), list("ol", "one") + "<p>After</p>");
});

test("blank and whitespace-only lines render nothing", () => {
  assert.equal(body(""), "");
  assert.equal(body("\n   \n\n"), "");
  assert.equal(body("One.\n\n\nTwo.  \r"), "<p>One.</p><p>Two.</p>");
});

test("markup in article text is escaped, never rendered", () => {
  const html = body('<script>alert(1)</script>\n## <img src=x onerror="alert(1)">\n- **<b>x</b>**\n1. <a href="javascript:alert(1)">x</a>');
  assert.doesNotMatch(html, /<(script|img|b|a)[ >]/);
  assert.ok(html.includes("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>"));
  assert.ok(html.includes("<h3>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</h3>"));
  assert.ok(html.includes("<strong>&lt;b&gt;x&lt;/b&gt;</strong>"));
});

test("every catalog article renders without leftover markdown", () => {
  for (const asset of ASSETS) {
    const html = body(asset.article);
    assert.match(html, /^<h3>/, asset.symbol);
    assert.doesNotMatch(html, /\*\*|>## |<p>- |<(em|strong)>\s/, asset.symbol);
  }
});
