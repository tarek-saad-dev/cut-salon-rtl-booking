import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProbe, probeUrl, curlArgs, PATHS } from "./delivery-audit.mjs";

test("allows only fixed read-only public and loopback paths", () => {
  for (const path of PATHS) assert.equal(probeUrl("https://cutsaloon.com",path),"https://cutsaloon.com"+path);
  assert.throws(()=>probeUrl("https://other.example","/"));
  assert.throws(()=>probeUrl("https://cutsaloon.com","/api/club/auth/start"));
  assert.throws(()=>probeUrl("https://cutsaloon.com","/book?phone=123"));
  const args=curlArgs("http://127.0.0.1:3002","/book");
  assert.equal(args[0],"--disable");
  assert.ok(args.includes("GET"));
  assert.ok(args.includes("--max-time"));
  assert.ok(!args.includes("--location"));
});
test("reports final response metrics and never copies cookie or authorization headers",()=>{
  const result=parseProbe("HTTP/1.1 200 Connection established\r\nProxy-Authorization: hidden\r\n\r\nHTTP/2 200\r\ncache-control: public, max-age=86400\r\nSet-Cookie: secret\r\ncontent-encoding: gzip\r\n\r\nCUT_AUDIT_METRICS:200 2 0.123 0.456 24182\n");
  assert.deepEqual(result,{status:200,httpVersion:"2",ttfbMs:123,totalMs:456,downloadedBytes:24182,headers:{"cache-control":"public, max-age=86400","content-encoding":"gzip"}});
});
test("rejects incomplete or nonnumeric metrics",()=>{
  assert.throws(()=>parseProbe("invalid"));
  assert.throws(()=>parseProbe("CUT_AUDIT_METRICS:200 2 bad 0.1 4"));
});
