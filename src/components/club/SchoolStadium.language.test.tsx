import {describe,it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {LanguageProvider,useLanguage} from '@/context/LanguageContext';
import SchoolStadium from './SchoolStadium';
import {crewMessage} from './UniversityCrew';
const flags=vi.hoisted(()=>({demo:true}));
vi.mock('./fun/ClubFunContext',()=>({useClubFun:()=>({demo:flags.demo})}));
vi.mock('./CutClubStory',()=>({StoryOverlay:({title,src}:{title:string;src:string})=><div role="dialog" aria-label={title}>{src}</div>}));
function App(){const {setLang}=useLanguage();return <><button onClick={()=>setLang('en')}>EN</button><button onClick={()=>setLang('ar')}>AR</button><SchoolStadium/></>}
function show(state:string){window.history.replaceState({},'', '/club?school='+state);localStorage.setItem('cut-salon-lang','ar');return render(<LanguageProvider><App/></LanguageProvider>)}
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks();vi.unstubAllGlobals();flags.demo=true;});
describe('student card language',()=>{
 it.each(['UNKNOWN_CODE','constructor','__proto__','toString'])('uses bilingual generic fallback for unknown server code %s',async(code)=>{
  expect(crewMessage(code,'ar')).toBe('مقدرناش نكمل دلوقتي. جرّب تاني.');
  expect(crewMessage(code,'en')).toBe('Could not complete this right now. Try again.');
  flags.demo=false;
  vi.stubGlobal('fetch',vi.fn(async(url:string,init?:RequestInit)=>new Response(JSON.stringify(init?.method==='POST'?{ok:false,code}:url.startsWith('/api/club/schools')?{ok:true,schools:[]}:{ok:true,status:'NONE',school:null,expiresOn:null,seats:[],board:[],services:[],capEgp:null}),{status:init?.method==='POST'?400:200})));
  show('join');fireEvent.click(await screen.findByTestId('club-school-door-school'));
  fireEvent.change(await screen.findByTestId('club-school-search'),{target:{value:'Test School'}});
  fireEvent.click(await screen.findByTestId('club-school-add'));
  await screen.findByText('مقدرناش نكمل دلوقتي. جرّب تاني.');
  fireEvent.click(screen.getByText('EN'));await screen.findByText('Could not complete this right now. Try again.');
 });
 it('switches choices and school search in both directions',async()=>{
  show('join');await screen.findByText('طالب؟ خد خصم مع زمايلك');fireEvent.click(screen.getByText('EN'));await screen.findByText('Student? Earn a discount with classmates');
  fireEvent.click(screen.getByTestId('club-school-door-school'));await screen.findByPlaceholderText('For example: El Nasr School');
  fireEvent.click(screen.getByText('AR'));await screen.findByPlaceholderText('مثلًا: مدرسة النصر');
 });
 it('keeps real school name untouched and switches aria and the selected story language',async()=>{
  show('pending');await screen.findByText('مدرسة النصر الثانوية');fireEvent.click(screen.getByText('EN'));await screen.findByText('Show your school ID to the cashier');
  expect(screen.getByTestId('club-school').getAttribute('dir')).toBe('ltr');
  fireEvent.click(screen.getByTestId('club-school-story'));expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('How schools work in CUT CLUB');
  expect(screen.getByRole('dialog').textContent).toBe('/cut-club-school-story-en.html?embed=1');
  fireEvent.click(screen.getByText('AR'));expect(screen.getByTestId('club-school').getAttribute('dir')).toBe('rtl');
  expect(screen.getByRole('dialog').textContent).toBe('/cut-club-school-story.html?embed=1');
 });
 it('generates localized school share copy without sending or opening anything',async()=>{
  const share=vi.fn(async(_data:{text:string})=>{});Object.defineProperty(navigator,'share',{configurable:true,value:share});
  try{
   show('ready');await screen.findByText('مدرسة النصر الثانوية');
   fireEvent.click(screen.getByText('EN'));fireEvent.click(await screen.findByRole('button',{name:'Invite classmates'}));
   expect(share.mock.calls[0]?.[0]).toMatchObject({text:expect.stringContaining('I’m at مدرسة النصر الثانوية on CUT CLUB')});
   fireEvent.click(screen.getByText('AR'));fireEvent.click(await screen.findByRole('button',{name:'ادعي زمايلك'}));
   expect(share.mock.calls[1]?.[0]).toMatchObject({text:expect.stringContaining('انا في مدرسة النصر الثانوية على CUT CLUB')});
  }finally{delete (navigator as {share?:unknown}).share;}
 });
 it('localizes crew joining and member cards without altering raw names',async()=>{
  show('crew-join');await screen.findByText('جروب الجامعة');fireEvent.click(screen.getByText('EN'));await screen.findByText('Create a crew for friends');
  fireEvent.click(screen.getByTestId('club-crew-mode-create'));await screen.findByPlaceholderText('For example: Engineering crew');
  cleanup();show('crew');await screen.findByText('شلة هندسة');fireEvent.click(screen.getByText('EN'));await screen.findByText('Crew members');
  expect(screen.getByText('شلة هندسة')).toBeTruthy();
  fireEvent.click(screen.getByTestId('club-school-story'));expect(screen.getByRole('dialog').textContent).toBe('/cut-club-crew-story-en.html?embed=1');
  fireEvent.click(screen.getByText('AR'));expect(screen.getByRole('dialog').textContent).toBe('/cut-club-crew-story.html?embed=1');
 });
});

describe('static student story variants',()=>{
 it.each(['school','crew'])('preserves %s story timing, numeric animations and no untranslated Arabic',kind=>{
  const ar=readFileSync('public/cut-club-'+kind+'-story.html','utf8');
  const en=readFileSync('public/cut-club-'+kind+'-story-en.html','utf8');
  const isSchool=kind==='school';
  const timing=(s:string)=>Array.from(s.matchAll(/label:'[^']*',dur:(\d+)/g),m=>Number(m[1]));
  expect(timing(en)).toEqual(timing(ar));
  expect(timing(en)).toEqual(isSchool?[7000,8000,9000,10000,10000,10000,8500,9000]:[7500,8000,9000,10000,9500]);
  expect(en).not.toMatch(/\p{Script=Arabic}/u);
  for(const exact of isSchool?['[[5,5],[10,10],[20,15],[30,20],[45,25],[60,30],[80,35],[100,40]]','cnt(180,312,0,20,.6,1.4','c:[0,12]']:['crewRing(180,200,118,20,.5,.24)','cnt(180,212,0,20,.5,4.8','[5,10,15,20].map']) {
    expect(ar).toContain(exact);expect(en).toContain(exact);
  }
 });
});
