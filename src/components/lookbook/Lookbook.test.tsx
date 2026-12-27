import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Lookbook, parseLookbook } from './Lookbook';

// Synthetic paths and descriptions are test data, never a public collection.
const fixtures = [
  { id: 'one', title: 'Example one', style: 'Fade', length: 'Short', image: { src: '/test/one.webp', alt: 'Synthetic example one', width: 400, height: 500 } },
  { id: 'two', title: 'Example two', style: 'Classic', length: 'Long', image: { src: '/test/two.webp', alt: 'Synthetic example two', width: 400, height: 500 } },
];

describe('isolated lookbook', () => {
  it('rejects invalid images and duplicate identifiers', () => {
    expect(parseLookbook([...fixtures, fixtures[0]])).toEqual([]);
    expect(parseLookbook([{ ...fixtures[0], image: { ...fixtures[0].image, src: 'https://example.com/image.jpg' } }])).toEqual([]);
    expect(parseLookbook([{ ...fixtures[0], image: { ...fixtures[0].image, alt: '' } }])).toEqual([]);
  });
  it('filters by style and length with native keyboard-accessible controls', () => {
    render(<Lookbook items={parseLookbook(fixtures)} />);
    expect(screen.getAllByRole('img')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Style'), { target: { value: 'Fade' } });
    expect(screen.getByText('Example one')).toBeTruthy();
    expect(screen.queryByText('Example two')).toBeNull();
    fireEvent.change(screen.getByLabelText('Length'), { target: { value: 'Long' } });
    expect(screen.getByText('No looks match these filters.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Style'), { target: { value: '' } });
    expect(screen.getByText('Example two')).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('loading')).toBe('lazy');
    expect(screen.queryByRole('link')).toBeNull();
  });
});
