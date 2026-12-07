import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedPath, selectAssets, probeArgs, parseProbe, cacheFindings, LOCAL_ORIGIN } from "./public-delivery-probe.mjs";

test("bounded discovery admits only one local static CSS and JS",()=>{
 const html='<link href="/_next/static/chunks/abc.css"><script src="https://other.example/_next/static/chunks/x.js"></script><script src="/_next/static/chunks/a.js"></script><link href="/_next/static/chunks/b.css">';
 assert.deepEqual(selectAssets(html),["/_next/static/chunks/abc.css","/_next/static/chunks/a.js"]);
 for(const path of ["/api/private","/book?phone=123","/_next/static/../x.js","//host/_next/static/x.js","/_next/static/a.js?x=1"]) assert.equal(allowedPath(path),false);
});
test("probe never follows redirects and restricts body capture",()=>{
 const a=probeArgs("/book","identity");
 assert.equal(a[0],"--disable");assert.ok(a.includes("GET"));assert.ok(!a.includes("--location"));
 assert.throws(()=>probeArgs("/book","compressed",true));assert.throws(()=>probeArgs("/api/private"));
});
test("reports selected final headers and separates private body from metrics",()=>{
 const r=parseProbe("HTTP/1.1 200 Connection established\r\n\r\nHTTP/2 200\r\ncontent-encoding: gzip\r\nset-cookie: secret\r\ncache-control: private, no-store\r\n\r\n<html>example</html>\nCUT_DELIVERY_METRICS:200 2 0.1 0.2 123\n",true);
 assert.deepEqual(r.metrics,{status:200,protocol:"2",ttfbMs:100,totalMs:200,downloadedBytes:123,headers:{"content-encoding":"gzip","cache-control":"private, no-store"}});
 assert.equal(r.body,"<html>example</html>");
 assert.ok(!("body" in parseProbe("HTTP/2 200\r\n\r\n\nCUT_DELIVERY_METRICS:200 2 0.1 0.2 123\n")));
 assert.throws(()=>parseProbe("bad"));
});

test("preserves multiple cache-control fields and allows only fixed local upstream",()=>{
 const r=parseProbe("HTTP/2 200\r\nCache-Control: private, no-store\r\nCache-Control: no-transform\r\n\r\n\nCUT_DELIVERY_METRICS:200 2 0.1 0.2 123\n");
 assert.equal(r.metrics.headers["cache-control"],"private, no-store, no-transform");
 assert.equal(probeArgs("/book","compressed",false,LOCAL_ORIGIN).at(-1),LOCAL_ORIGIN+"/book");
 assert.throws(()=>probeArgs("/book","compressed",false,"http://127.0.0.1:22"));
});
test("distinguishes expected cache policy from missing or contradictory directives",()=>{
 const row=(path,cache)=>({path,encoding:"compressed",status:200,headers:{"cache-control":cache}});
 assert.deepEqual(cacheFindings([row("/book","private, no-store, no-transform"),row("/_next/static/chunks/a.js","public, max-age=31536000, immutable"),row("/hero-1280.webp","public, max-age=86400, must-revalidate")]),[]);
 assert.deepEqual(cacheFindings([row("/book","no-transform"),row("/_next/static/chunks/a.js","no-transform"),row("/hero-1280.webp","no-transform")]).map(x=>x.code),["BOOK_CACHE_POLICY_REVIEW","STATIC_CACHE_LIFETIME_REVIEW","ARTWORK_CACHE_LIFETIME_REVIEW"]);
 assert.equal(cacheFindings([row("/book","public, max-age=60, no-store")]).length,1);
});
