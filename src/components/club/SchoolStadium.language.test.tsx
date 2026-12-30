import {describe,it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {LanguageProvider,useLanguage} from '@/context/LanguageContext';
import SchoolStadium from './SchoolStadium';
vi.mock('./fun/ClubFunContext',()=>({useClubFun:()=>({demo:true})}));
vi.mock('./CutClubStory',()=>({StoryOverlay:({title,src}:{title:string;src:string})=><div role="dialog" aria-label={title}>{src}</div>}));
function App(){const {setLang}=useLanguage();return <><button onClick={()=>setLang('en')}>EN</button><button onClick={()=>setLang('ar')}>AR</button><SchoolStadium/></>}
function show(state:string){window.history.replaceState({},'', '/club?school='+state);localStorage.setItem('cut-salon-lang','ar');return render(<LanguageProvider><App/></LanguageProvider>)}
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks();});
describe('student card language',()=>{
 it('switches choices and school search in both directions',async()=>{
  show('join');await screen.findByText('طالب؟ خد خصم مع زمايلك');fireEvent.click(screen.getByText('EN'));await screen.findByText('Student? Earn a discount with classmates');
  fireEvent.click(screen.getByTestId('club-school-door-school'));await screen.findByPlaceholderText('For example: El Nasr School');
  fireEvent.click(screen.getByText('AR'));await screen.findByPlaceholderText('مثلًا: مدرسة النصر');
 });
 it('keeps real school name untouched and switches aria and explicit story language',async()=>{
  show('pending');await screen.findByText('مدرسة النصر الثانوية');fireEvent.click(screen.getByText('EN'));await screen.findByText('Show your school ID to the cashier');
  expect(screen.getByTestId('club-school').getAttribute('dir')).toBe('ltr');
  fireEvent.click(screen.getByTestId('club-school-story'));expect(screen.getByRole('dialog').getAttribute('aria-label')).toContain('Arabic story');
  fireEvent.click(screen.getByText('AR'));expect(screen.getByTestId('club-school').getAttribute('dir')).toBe('rtl');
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
 });
});
