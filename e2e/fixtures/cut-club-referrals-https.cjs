// Test-only HTTPS front door for the production-built Next app.
// Keep production cookie names/attributes and CSRF origin checks unchanged.
const https = require("node:https");
const http = require("node:http");
const { spawn, spawnSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const host = "127.0.0.1";
const tlsPort = 3113;
const appPort = 3114;
const authority = host + ":" + tlsPort;
if (process.env.CUT_CLUB_BROWSER_FIXTURE !== "1" ||
    process.env.CUT_CLUB_PUBLIC_ORIGIN !== "https://" + authority ||
    process.env.CUT_CLUB_CASHER_ORIGIN !== "https://cut-club-fixture.invalid" ||
    process.env.CUT_CLUB_BFF_SHARED_KEY !== "synthetic-cut-club-browser-fixture-key-only") {
  throw new Error("Refusing HTTPS fixture outside the synthetic test environment");
}

const dir = mkdtempSync(join(tmpdir(), "cut-club-e2e-tls-"));
let credentials;
try {
  const key = join(dir, "key.pem");
  const cert = join(dir, "cert.pem");
  const result = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048",
    "-nodes", "-days", "1", "-subj", "/CN=127.0.0.1",
    "-addext", "subjectAltName=IP:127.0.0.1", "-keyout", key, "-out", cert],
    { stdio: ["ignore", "ignore", "pipe"] });
  if (result.status !== 0) throw new Error("Could not generate ephemeral HTTPS fixture certificate");
  credentials = { key: readFileSync(key), cert: readFileSync(cert) };
} finally {
  // Keys are now in memory only, even if Playwright terminates the process.
  rmSync(dir, { recursive: true, force: true });
}

let child;
let stopping = false;
let appReady = false;
const proxy = https.createServer(credentials, (req, res) => {
  if (req.headers.host !== authority || !req.url?.startsWith("/") || req.url.startsWith("//")) {
    res.writeHead(400).end();
    return;
  }
  if (!appReady) { res.writeHead(503).end(); return; }
  const headers = { ...req.headers, host: authority, "x-forwarded-host": authority,
    "x-forwarded-proto": "https", "x-forwarded-port": String(tlsPort),
    "x-forwarded-for": host };
  delete headers.forwarded;
  const upstream = http.request({ hostname: host, port: appPort, path: req.url,
    method: req.method, headers }, response => {
    res.writeHead(response.statusCode || 502, response.headers);
    response.pipe(res);
  });
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502).end();
    else res.destroy();
  });
  req.on("aborted", () => upstream.destroy());
  res.on("close", () => { if (!res.writableEnded) upstream.destroy(); });
  req.pipe(upstream);
});

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  proxy.close();
  proxy.closeAllConnections();
  if (!child || child.exitCode !== null || child.signalCode !== null) {
    process.exit(code);
  }
  child.once("exit", () => process.exit(code));
  child.kill("SIGTERM");
  setTimeout(() => { child.kill("SIGKILL"); process.exit(code); }, 4000).unref();
}
process.on("SIGTERM", () => stop());
process.on("SIGINT", () => stop());
proxy.on("error", error => { console.error(error.message); stop(1); });
// Bind before launching Next, so an occupied TLS port cannot be reused.
proxy.listen(tlsPort, host, () => {
  child = spawn(process.execPath, [require.resolve("next/dist/bin/next"),
    "start", "--hostname", host, "-p", String(appPort)], { stdio: ["ignore", "pipe", "inherit"] });
  let output = "";
  child.stdout.on("data", chunk => {
    process.stdout.write(chunk);
    output = (output + chunk.toString()).slice(-4096);
    // Do not proxy to a possibly pre-existing listener on appPort.
    if (/Ready in [0-9]/.test(output)) appReady = true;
  });
  child.on("error", error => { console.error(error.message); stop(1); });
  child.on("exit", code => { if (!stopping) stop(code || 1); });
});
