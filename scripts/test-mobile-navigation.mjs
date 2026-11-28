import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const nav=readFileSync(new URL("../responsive-navigation.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../mobile-navigation.css",import.meta.url),"utf8");
const evaluations=readFileSync(new URL("../staff-evaluation.js",import.meta.url),"utf8");

assert.match(html,/href="mobile-navigation\.css(?:\?v=\d+)?"/,"Mobile navigation stylesheet must be loaded");
assert.match(html,/src="responsive-navigation\.js\?v=\d+"/,"Mobile navigation script must be loaded by the app");
assert.match(html,/aria-controls="sidebar"/,"Mobile menu trigger must reference the sidebar");
assert.match(html,/aria-expanded="false"/,"Mobile menu trigger must expose expanded state");
assert.match(html,/app\.dataset\.role=currentUser\.role/,"Current role must be exposed on the app root");

const navBlock=nav.match(/const NAV=\{([\s\S]*?)\n  \};/);
assert.ok(navBlock,"Role navigation map must exist");
const allowBlock=html.match(/const allowed = \{([\s\S]*?)\n    \};/);
assert.ok(allowBlock,"showPage role access map must exist");

const allowedByRole=new Map();
for(const match of allowBlock[1].matchAll(/"([^"]+)"\s*:\s*\[([^\]]*)\]/g)){
  allowedByRole.set(match[1],new Set([...match[2].matchAll(/"([^"]+)"/g)].map(x=>x[1])));
}

let rolesChecked=0;
for(const match of navBlock[1].matchAll(/"([^"]+)"\s*:\s*\[([\s\S]*?)\]\s*,?/g)){
  const role=match[1];
  const directPages=[...match[2].matchAll(/page:"([^"]+)"/g)].map(x=>x[1]);
  assert.ok(allowedByRole.has(role),`Role ${role} must have an access list in showPage()`);
  for(const page of directPages){
    assert.ok(allowedByRole.get(role).has(page),`${role} bottom navigation contains unauthorized route ${page}`);
    const staticPage=html.includes(`id="page-${page}"`);
    const dynamicPage=evaluations.includes(`section.id="page-${page}"`);
    assert.ok(staticPage || dynamicPage,`Missing static/dynamic page section for ${page}`);
  }
  assert.match(match[2],/action:"more"/,`${role} must provide the More entry`);
  rolesChecked++;
}
assert.equal(rolesChecked,3,"All three supported roles must have bottom navigation");

assert.match(nav,/window\.toggleSidebar\(\)/,"More must open/close the existing sidebar");
assert.match(nav,/event\.key==="Escape"/,"Sidebar drawer must close with Escape");
assert.match(nav,/aria-current/,"Current navigation page must be announced accessibly");
assert.match(css,/env\(safe-area-inset-bottom\)/,"Bottom navigation must respect device safe area");
assert.match(css,/\.nev-nav-item[\s\S]*?min-height:52px/,"Bottom navigation controls need comfortable touch height");
assert.match(css,/@media\(max-width:800px\)/,"Mobile navigation breakpoint must be defined");
assert.match(css,/@media\(min-width:801px\)/,"Desktop must hide the bottom navigation");

console.log(`Mobile navigation checks passed for ${rolesChecked} roles.`);
