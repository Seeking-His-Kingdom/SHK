import assert from "node:assert/strict";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { SiteFrame } from "../../app/shared/SiteFrame";
import { DirectoryPage } from "../../app/shared/DirectoryPage";
import { Example } from "./Example";

function render(search: string) {
  const html = renderToString(
    <StaticRouter location={"/directory-review" + search}>
      <SiteFrame><Example /></SiteFrame>
    </StaticRouter>,
  );
  assert.equal(html.match(/<main\b/g)?.length, 1);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  return html;
}

const index = render("?view=index");
assert.match(index, /data-content-width="standard"/);
assert.doesNotMatch(index, /directory__controls|directory__filter|directory__metadata/);
const wide = render("?q=cedar");
assert.match(wide, /data-content-width="wide"/);
assert.match(wide, /Cedar Ridge/);
assert.match(wide, /Cedar Grove/);
assert.doesNotMatch(wide, /Lake Loop|<h2>Lookouts/);
assert.match(render("?q=absent"), /No matching entries/);
assert.match(render("?state=loading"), /feedback-crown/);
assert.match(render("?state=unavailable"), /Directory unavailable/);
assert.match(render("?state=error"), /Retry/);
assert.match(render("?item=Lake+Loop"), /<h1>Lake Loop/);
assert.match(render("?item=missing"), /Page not found/);

const external = renderToString(
  <StaticRouter location="/">
    <DirectoryPage heading="Example" groups={[{
      id: "group",
      items: [{ id: "external", label: "Example", href: "https://example.invalid/", newTabLabel: "Opens in a new tab" }],
    }]} />
  </StaticRouter>,
);
assert.match(external, /target="_blank" rel="noopener noreferrer"/);
assert.match(external, /Opens in a new tab/);
