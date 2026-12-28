import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import CutClubExperience from '../CutClubExperience';
import { DEMO, DEMO_MEMBER } from './demoData';
vi.mock('next/navigation', async orig => ({ ...(await orig<typeof import('next/navigation')>()), useRouter: () => ({replace:vi.fn(),refresh:vi.fn(),push:vi.fn()}), usePathname: () => '/club' }));
vi.mock('@/components/MainNav', () => ({ default: () => null }));
vi.mock('@/components/GlobalMobileNav', () => ({ default: () => null }));
afterEach(() => { window.localStorage.clear(); vi.unstubAllGlobals(); });
function Switch() { const {lang,setLang}=useLanguage();return <button onClick={()=>setLang(lang==='ar'?'en':'ar')}>Switch</button>; }
it('switches the member reward screen, catalog names, navigation and direction without remounting', () => {
  const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
  render(<LanguageProvider><Switch/><CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea='rewards'/></LanguageProvider>);
  fireEvent.click(screen.getByRole('tab',{name:'المتجر'}));
  fireEvent.click(screen.getByRole('button',{name:'Switch'}));
  expect(screen.getByTestId('cut-club-experience')).toHaveAttribute('dir','ltr');
  expect(screen.getByRole('heading',{name:'Rewards'})).toBeInTheDocument();
  expect(screen.getByRole('tab',{name:'Store'})).toHaveAttribute('aria-selected','true');
  expect(screen.getByTestId('club-store-list')).toHaveTextContent('20% OFF HAIRCUT');
  expect(screen.getByTestId('club-store-list')).not.toHaveTextContent(/[\u0660-\u0669]/);
  expect(screen.getByRole('navigation',{name:'CUT CLUB mobile'})).toHaveTextContent('Wallet');
  fireEvent.click(screen.getByRole('button',{name:'Switch'}));
  expect(screen.getByTestId('cut-club-experience')).toHaveAttribute('dir','rtl');
  expect(screen.getByRole('tab',{name:'المتجر'})).toHaveAttribute('aria-selected','true');
  expect(fetch).not.toHaveBeenCalled();
});

import CutClubAuth from '../CutClubAuth';
it('localizes the logged-out phone form without changing authentication', () => {
  const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
  render(<LanguageProvider routeLanguage='en'><CutClubAuth/></LanguageProvider>);
  expect(screen.getByRole('heading',{name:'Welcome to CUT CLUB'})).toBeInTheDocument();
  expect(screen.getByLabelText('Mobile number')).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Continue via WhatsApp'})).toBeInTheDocument();
  // Only the read of whether the WhatsApp code is paused; no sign-in request.
  expect(fetch.mock.calls.every(([url])=>url==='/api/club/auth/mode')).toBe(true);
});
