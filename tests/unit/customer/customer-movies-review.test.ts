import { describe, expect, it } from 'vitest';
import { mapMovieServer, safeExternalUrl } from '@/features/customer/movies/lib/map-movie-server';
import { customerReviewSchema } from '@/features/customer/review/schemas/review.schema';

describe('customer movie servers', () => {
  it('maps a row and clamps the rating', () => {
    expect(mapMovieServer({ id: 4, name: 'FTP', url: 'ftp.example', details: null, rating: '9', image_url: '' })).toEqual({
      id: '4',
      name: 'FTP',
      url: 'ftp.example',
      details: '',
      rating: 5,
      imageUrl: null,
    });
    expect(mapMovieServer({ rating: '' }).rating).toBeNull();
  });

  it('only opens http(s) links', () => {
    expect(safeExternalUrl('10.0.0.5:8080')).toBe('http://10.0.0.5:8080/');
    expect(safeExternalUrl('https://tv.example.com/live')).toBe('https://tv.example.com/live');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('  ')).toBeNull();
  });
});

describe('customer review schema', () => {
  const ok = { name: 'Rahim', role: '', company: '', quote: 'Fast and stable internet.', rating: 5 };
  it('accepts a complete review', () => {
    expect(customerReviewSchema.safeParse(ok).success).toBe(true);
  });
  it('needs a name, a 10+ char review and a 1-5 rating', () => {
    expect(customerReviewSchema.safeParse({ ...ok, name: ' ' }).success).toBe(false);
    expect(customerReviewSchema.safeParse({ ...ok, quote: 'short' }).success).toBe(false);
    expect(customerReviewSchema.safeParse({ ...ok, rating: 0 }).success).toBe(false);
    expect(customerReviewSchema.safeParse({ ...ok, rating: 6 }).success).toBe(false);
  });
});
