import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Artists from './Artists';

const list = vi.fn();
const branches = vi.fn();
vi.mock('@/lib/booking-api', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/booking-api')>()), listGlobalBarbers: (...args: unknown[]) => list(...args), listPublicBranches: (...args: unknown[]) => branches(...args) }));
const branch = { branchCode: 'GLEEM', branchName: 'Gleem', shortName: 'Gleem' };
const barber = { id: 12, name: 'Ali', nameAr: 'علي', nameEn: 'Ali', branches: [{ branchCode: 'GLEEM', branchName: 'Gleem' }], isBookableOnline: true };
beforeEach(() => { list.mockReset(); branches.mockReset(); branches.mockResolvedValue({ data: [branch] }); });
describe('artist discovery', () => {
  it('shows only eligible artists and links to the profile and booking handoff', async () => {
    list.mockResolvedValue({ data: [barber, { ...barber, id: 13, nameEn: 'Hidden', branches: [{ branchCode: 'PRIVATE' }] }, { ...barber, id: 14, nameEn: 'Inactive', isBookableOnline: false }] });
    render(<Artists lang="en" />);
    expect(screen.getByText('Loading artists…')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Ali/i })).toHaveAttribute('href', '/en/artists/12');
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
    expect(screen.queryByText('Inactive')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ali' })).toBeInTheDocument();
  });
  it('shows a profile with the existing book-with-artist URL', async () => {
    list.mockResolvedValue({ data: [barber] });
    render(<Artists lang="ar" empId="12" />);
    expect(await screen.findByRole('heading', { name: 'علي' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /احجز/ })).toHaveAttribute('href', '/book?mode=barber&empId=12');
  });
  it('reports invalid, unavailable, and failed data distinctly', async () => {
    list.mockResolvedValue({ data: [] });
    const view = render(<Artists lang="en" empId="bad" />);
    expect(screen.getByText('This artist link is invalid.')).toBeInTheDocument();
    view.rerender(<Artists lang="en" empId="99" />);
    expect(await screen.findByText('This artist is unavailable.')).toBeInTheDocument();
    view.unmount();
    list.mockRejectedValue(new Error('offline'));
    render(<Artists lang="en" />);
    await waitFor(() => expect(screen.getByText('Artists are temporarily unavailable. Please try again.')).toBeInTheDocument());
  });
});
