import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ClientPage from './page';

const lookup = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(), useRouter: () => ({push: vi.fn()}) }));
vi.mock('@/lib/clientWebsiteApi', () => ({ lookupClientByMobile: lookup, updateClientProfile: vi.fn(), ClientLookupHttpError: class extends Error { constructor(public status: number) { super(); } } }));
vi.mock('@/lib/clientStorage', () => ({saveClient: vi.fn(), clearClient: vi.fn()}));

describe('My Account lookup', () => {
  beforeEach(() => lookup.mockReset());
  it('normalizes international digits and offers booking and club signup when missing', async () => {
    lookup.mockResolvedValue({ok:true, found:false});
    render(<ClientPage/>);
    fireEvent.change(screen.getByPlaceholderText('01xxxxxxxxx'), {target:{value:'+20 ١٠٠٠٠٠٠٠٠٠'}});
    fireEvent.click(screen.getByRole('button', {name:'دخول'}));
    await screen.findByRole('alert');
    expect(lookup).toHaveBeenCalledWith('01000000000');
    expect(screen.getByRole('link', {name:'التسجيل في CUT CLUB'}).getAttribute('href')).toBe('/cut-club/signup');
    expect(screen.getByRole('link', {name:'احجز زيارتك الأولى'}).getAttribute('href')).toBe('/book');
  });
  it('shows an existing account', async () => {
    lookup.mockResolvedValue({ok:true, found:true, client:{id:1, name:'Test Client', mobile:'01000000000'}});
    render(<ClientPage/>);
    fireEvent.change(screen.getByPlaceholderText('01xxxxxxxxx'), {target:{value:'01000000000'}});
    fireEvent.click(screen.getByRole('button', {name:'دخول'}));
    expect(await screen.findByText('Test Client')).toBeTruthy();
  });
  it('does not describe an ambiguous response as missing', async () => {
    lookup.mockResolvedValue({ok:false, found:false});
    render(<ClientPage/>);
    fireEvent.change(screen.getByPlaceholderText('01xxxxxxxxx'), {target:{value:'01000000000'}});
    fireEvent.click(screen.getByRole('button', {name:'دخول'}));
    expect((await screen.findByRole('alert')).textContent).toContain('غير واضحة');
  });
  it('ignores a stale result and prevents duplicate submissions', async () => {
    let resolve!: (value: unknown) => void;
    lookup.mockReturnValue(new Promise(r => {resolve = r;}));
    render(<ClientPage/>);
    const input = screen.getByPlaceholderText('01xxxxxxxxx');
    fireEvent.change(input, {target:{value:'01000000000'}});
    fireEvent.click(screen.getByRole('button', {name:'دخول'}));
    fireEvent.keyDown(input, {key:'Enter'});
    expect(lookup).toHaveBeenCalledTimes(1);
    fireEvent.change(input, {target:{value:'01100000000'}});
    resolve({ok:true, found:false});
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});
