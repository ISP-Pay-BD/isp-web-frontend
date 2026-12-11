import { beforeEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/lib/api/client';
import { platformService } from '@/lib/api/services/platform.service';

vi.mock('@/lib/api/client', async (original) => ({
  ...(await original<typeof import('@/lib/api/client')>()),
  http: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

describe('platform showcase contract', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads the bare category list, target and highlights from attrs_json', async () => {
    vi.mocked(http.get).mockResolvedValue([
      { id: 4, title: 'App', published: false, sort_order: 2, attrs_json: { target: 'mobile', bullets: ['a', 'b'] } },
    ]);

    const { items, total } = await platformService.getShowcaseSections();

    expect(vi.mocked(http.get).mock.calls[0].slice(0, 2)).toEqual(['/v1/platform/showcase', { kind: 'category' }]);
    expect(total).toBe(1);
    expect(items[0]).toMatchObject({ id: '4', name: 'App', target: 'mobile', status: 'inactive', sortOrder: 2, bullets: ['a', 'b'] });
  });

  it('sends title, published and attrs_json', async () => {
    await platformService.createShowcase({ name: 'Web', target: 'website', bullets: 'one\n\n two ', sort_order: 1, status: 'active' });

    expect(http.post).toHaveBeenCalledWith('/v1/platform/showcase', {
      kind: 'category',
      title: 'Web',
      sort_order: 1,
      published: true,
      attrs_json: { target: 'website', bullets: ['one', 'two'] },
    });
  });
});
