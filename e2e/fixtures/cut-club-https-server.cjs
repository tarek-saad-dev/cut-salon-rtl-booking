// Test-only TLS terminator for the existing production Next.js build.
const {spawn,spawnSync}=require('node:child_process');
const {mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const https=require('node:https');
const http=require('node:http');
if(process.env.CUT_CLUB_BROWSER_FIXTURE!=='1'||
   process.env.CUT_CLUB_PUBLIC_ORIGIN!=='https://127.0.0.1:3113'||
   process.env.CUT_CLUB_CASHER_ORIGIN!=='https://cut-club-fixture.invalid'||
   process.env.CUT_CLUB_BFF_SHARED_KEY!=='synthetic-cut-club-browser-fixture-key-only'||
   process.env.CUT_CLUB_FIXTURE_PRELOAD!==resolve('e2e/fixtures/cut-club-referrals.cjs'))
  throw Error('isolated fixture configuration required');
const dir=mkdtempSync(join(tmpdir(),'cutclub-tls-'));
let child,server,stopping=false;
function stop(code){
  if(stopping)return;
  stopping=true;
  if(server){server.close();server.closeAllConnections();}
  if(child&&child.exitCode===null)child.kill('SIGTERM');
  rmSync(dir,{recursive:true,force:true});
  process.exitCode=code;
}
process.once('SIGINT',()=>stop(0));
process.once('SIGTERM',()=>stop(0));
process.once('exit',()=>rmSync(dir,{recursive:true,force:true}));
try{
  const key=join(dir,'key.pem'),cert=join(dir,'cert.pem');
  const generated=spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
    '-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore'});
  if(generated.status!==0)throw Error('fixture TLS generation failed');
  child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','-p','3114'],{
    stdio:'inherit',env:{...process.env,NODE_OPTIONS:(process.env.NODE_OPTIONS||'')+' --require='+process.env.CUT_CLUB_FIXTURE_PRELOAD}
  });
  child.once('error',()=>stop(1));
  child.once('exit',()=>{if(!stopping)stop(1);});
  server=https.createServer({key:readFileSync(key),cert:readFileSync(cert)},(req,res)=>{
    if(req.headers.host!=='127.0.0.1:3113'||!req.url?.startsWith('/')||req.url.startsWith('//')){
      res.writeHead(400).end();return;
    }
    const upstream=http.request({hostname:'127.0.0.1',port:3114,path:req.url,method:req.method,
      headers:{...req.headers,'x-forwarded-host':'127.0.0.1:3113','x-forwarded-proto':'https',
        'x-forwarded-port':'3113','x-forwarded-for':'127.0.0.1'}},reply=>{
      res.writeHead(reply.statusCode||502,reply.headers);reply.pipe(res);
    });
    upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end();});
    req.on('aborted',()=>upstream.destroy());
    res.on('close',()=>{if(!res.writableEnded)upstream.destroy();});
    req.pipe(upstream);
  });
  server.once('error',()=>stop(1));
  server.listen(3113,'127.0.0.1');
}catch(error){stop(1);throw error;}
