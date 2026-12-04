import { test } from "node:test";
import assert from "node:assert/strict";
import { inspectPage, inspectSitemap, inspectRobots, inspectDiscovery, requiredPaths, runMonitor } from "./seo-monitor.mjs";
const origin = "https://cutsaloon.com";
const url = path => origin + path;
const page = (path, ar, en) => '<link href="'+url(path)+'" rel="canonical">'+(ar ? [["ar-EG",ar],["en",en],["x-default",ar]].map(([lang,target])=>'<link href="'+url(target)+'" hreflang="'+lang+'" rel="alternate">').join("") : "")+'<h1>Title</h1><script type="application/ld+json">'+JSON.stringify({"@graph":[{"@type":"WebPage",url:url(path)},...["gleem","camp-caesar"].map(id=>({"@type":"HairSalon","@id":origin+"/#"+id}))]})+'</script>';
test("strict canonical and reciprocal locale checks, equivalent root URL",()=>{
 const html=page("/", "/", "/en");
 assert.deepEqual(inspectPage("/",html.replaceAll('href="'+origin+'/"','href="'+origin+'"')),[]);
 assert.ok(inspectPage("/",html.replace('href="'+origin+'/"','href="https://other.test/"')).includes("canonical mismatch"));
 assert.ok(inspectPage("/",html.replace('hreflang="en"','hreflang="fr"')).includes("hreflang en mismatch"));
 assert.ok(inspectPage("/",html,"noindex").includes("unexpected noindex"));
});
test("archived page noindex can be meta or header",()=>{
 assert.deepEqual(inspectPage("/booking",'<meta content="noindex, follow" name="robots">'),[]);
 assert.deepEqual(inspectPage("/offers/november-protein","","noindex"),[]);
 assert.deepEqual(inspectPage("/booking",""),["missing noindex"]);
});
test("sitemap must include current public routes, never private or archive paths",()=>{
 const xml=requiredPaths.map(p=>"<loc>"+url(p)+"</loc>").join("");
 assert.deepEqual(inspectSitemap(xml),[]);
 assert.ok(inspectSitemap(xml+"<loc>"+url("/booking")+"</loc>").length);
 assert.ok(inspectSitemap(xml+"<loc>https://other.test/</loc>").length);
 assert.ok(inspectSitemap(xml.replace("<loc>"+url("/en")+"</loc>","")).length);
});
test("robots and directory policy",()=>{
 const robots=["Googlebot","Bingbot","OAI-SearchBot"].map(bot=>"User-agent: "+bot+"\nAllow: /").join("\n\n")+"\n\nSitemap: "+url("/sitemap.xml");
 assert.deepEqual(inspectRobots(robots),[]);
 assert.ok(inspectRobots(robots.replace("OAI-SearchBot","GPTBot")).length);
 const directory=requiredPaths.map(p=>"- [Page]("+url(p)+")").join("\n");
 assert.deepEqual(inspectDiscovery(directory),[]);
 assert.ok(inspectDiscovery(directory+"\n- [Private]("+url("/client")+")").length);
});
test("probe only fixed public GET paths, continues after failure, no external requests",async()=>{
 const seen=[];
 const results=await runMonitor(async(path,kind)=>{seen.push([path,kind]);throw Error("fixture unavailable");});
 assert.equal(results.length,25);
 assert.equal(new Set(seen.map(([path])=>path)).size,25);
 assert.ok(seen.every(([path])=>path.startsWith("/")&&!path.startsWith("//")));
 assert.ok(results.every(r=>!r.ok && r.errors.length===1));
});
