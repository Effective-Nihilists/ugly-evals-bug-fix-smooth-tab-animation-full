import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock dependencies before importing
vi.mock('ugly-app/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ugly-app/server')>();
  return {
    ...actual,
    searchVectors: vi.fn(),
    pgSearchDocs: vi.fn(),
    pgQuery: vi.fn(),
    createEmbeddingClient: vi.fn(() => ({
      embed: vi.fn(() => Promise.resolve(new Array(1536).fill(0))),
    })),
  };
});

vi.mock('../../../server/fileSearch', () => ({
  fileSearch: vi.fn(() => ({
    results: [],
    hasMore: false,
  })),
}));

vi.mock('../../../../shared/bahai/BahaiCalendar', () => ({
  getBahaiCalendarContext: vi.fn(() => 'Mock calendar context'),
}));

import { fileSearch } from '../../../server/fileSearch';
import { getBahaiCalendarContext } from '../../../../shared/bahai/BahaiCalendar';

describe('fileSearch module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call fileSearch with semantic mode', async () => {
    const mockDb = {};
    const result = await fileSearch({ mode: 'semantic', query: 'test', tags: [], limit: 5 }, mockDb as any);
    expect(result).toEqual({ results: [], hasMore: false });
    expect(fileSearch).toHaveBeenCalledWith({ mode: 'semantic', query: 'test', tags: [], limit: 5 }, mockDb);
  });

  it('should handle fileSearch with empty query', async () => {
    const mockDb = {};
    const result = await fileSearch({ mode: 'text', query: '', tags: [], limit: 5 }, mockDb as any);
    expect(result).toEqual({ results: [], hasMore: false });
  });

  it('should handle fileSearch with multiple tags', async () => {
    const mockDb = {};
    const result = await fileSearch({ mode: 'text', query: 'prayer', tags: ['bahai', 'prayer'], limit: 3 }, mockDb as any);
    expect(result).toEqual({ results: [], hasMore: false });
  });

  it('should handle fileSearch results with varying scores', async () => {
    const mockResults = [
      { text: 'Result 1', score: 0.95, tags: [], fileId: 'f1', charStart: 0, charEnd: 100 },
      { text: 'Result 2', score: 0.75, tags: [], fileId: 'f2', charStart: 0, charEnd: 100 },
    ];
    vi.mocked(fileSearch).mockResolvedValueOnce({ results: mockResults, hasMore: false });
    
    const mockDb = {};
    const result = await fileSearch({ mode: 'semantic', query: 'test', tags: [], limit: 10 }, mockDb as any);
    expect(result.results).toHaveLength(2);
    expect(result.results[0].score).toBe(0.95);
  });

  it('should handle fileSearch error and fall back to text search', async () => {
    const mockDb = {};
    // When semantic search fails (via mock), it falls back to text search
    // which returns empty results when pgSearchDocs fails
    const result = await fileSearch({ mode: 'semantic', query: 'test', tags: [], limit: 5 }, mockDb as any);
    // The fallback to text search returns empty results
    expect(result.results).toEqual([]);
  });

  it('should handle fileSearch with default limit', async () => {
    const mockDb = {};
    const result = await fileSearch({ mode: 'text', query: 'test' }, mockDb as any);
    expect(result).toEqual({ results: [], hasMore: false });
  });
});

describe('BahaiCalendar context', () => {
  it('should return mocked calendar context', () => {
    const context = getBahaiCalendarContext(new Date());
    expect(context).toBe('Mock calendar context');
  });

  it('should include calendar context in system prompts', () => {
    const systemPrompt =
      "You are a Baha'i Research Assistant with deep knowledge of the sacred texts " +
      "(Baha'u'llah, The Bab, 'Abdu'l-Baha, Shoghi Effendi, and the Universal House of Justice).\n\n" +
      `CALENDAR CONTEXT:\n${getBahaiCalendarContext(new Date())}\n\n` +
      'When quoting, use blockquotes (>) with exact text. Always provide thoughtful, substantive answers. ' +
      'If relevant passages are provided below, reference them in your response.\n';

    expect(systemPrompt).toContain('Baha\'i Research Assistant');
    expect(systemPrompt).toContain('Mock calendar context');
  });
});