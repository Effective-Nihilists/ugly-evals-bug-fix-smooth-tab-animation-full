import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAiChatHandler } from '../../../server/aiChat';

vi.mock('ugly-app/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ugly-app/server')>();
  return {
    ...actual,
    searchVectors: vi.fn(),
    pgSearchDocs: vi.fn(),
    pgQuery: vi.fn(),
    createEmbeddingClient: vi.fn(() => ({
      embed: vi.fn(() => Promise.resolve(new Array(512).fill(0))),
    })),
  };
});

vi.mock('../../../shared/collections', () => ({
  collections: {
    file: { name: 'file' },
    fileFragment: { name: 'fileFragment' },
  },
}));

describe('aiChat Handler', () => {
  const mockWs = {
    send: vi.fn(),
  };
  const mockDb = {
    getDoc: vi.fn(),
    getDocs: vi.fn(),
    setDoc: vi.fn(),
    deleteDoc: vi.fn(),
    deleteQuery: vi.fn(),
  };
  const userId = 'user-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createAiChatHandler', () => {
    it('should return false for non-ai-message types', () => {
      const handler = createAiChatHandler(() => mockDb);

      const result = handler(mockWs as any, userId, { type: 'other', data: 'test' });
      expect(result).toBe(false);
    });

    it('should return false for wrapped non-ai-message types', () => {
      const handler = createAiChatHandler(() => mockDb);

      const result = handler(mockWs as any, userId, {
        type: 'wrapper',
        data: { type: 'other', text: 'test' },
      });
      expect(result).toBe(false);
    });

    it('should return true and send typing indicator for ai-message', async () => {
      const handler = createAiChatHandler(() => mockDb);

      mockWs.send.mockClear();

      const result = handler(mockWs as any, userId, {
        type: 'conv:ai-message',
        text: 'Hello',
        conversationId: 'conv-1',
      });

      expect(result).toBe(true);

      await vi.waitFor(() => {
        expect(mockWs.send).toHaveBeenCalledWith(
          JSON.stringify({
            type: 'conv:typing',
            conversationId: 'conv-1',
            typing: true,
          }),
        );
      });
    });

    it('should return true for wrapped ai-message format', async () => {
      const handler = createAiChatHandler(() => mockDb);

      mockWs.send.mockClear();

      const result = handler(mockWs as any, userId, {
        type: 'wrapper',
        data: {
          type: 'conv:ai-message',
          text: 'Hello wrapped',
          conversationId: 'conv-2',
        },
      });

      expect(result).toBe(true);
    });

    it('should generate a conversationId if not provided', async () => {
      const handler = createAiChatHandler(() => mockDb);

      mockWs.send.mockClear();

      const result = handler(mockWs as any, userId, {
        type: 'conv:ai-message',
        text: 'Hello',
      });

      expect(result).toBe(true);

      await vi.waitFor(() => {
        const typingCall = mockWs.send.mock.calls.find(
          (call) => JSON.parse(call[0]).type === 'conv:typing',
        );
        expect(typingCall).toBeDefined();
        expect(JSON.parse(typingCall![0]).conversationId).toBeDefined();
      });
    });

    it('should send typing=false when complete', async () => {
      const handler = createAiChatHandler(() => mockDb);

      mockWs.send.mockClear();

      handler(mockWs as any, userId, {
        type: 'conv:ai-message',
        text: 'Hello',
        conversationId: 'conv-complete',
      });

      await vi.waitFor(() => {
        expect(mockWs.send).toHaveBeenCalledWith(
          JSON.stringify({
            type: 'conv:typing',
            conversationId: 'conv-complete',
            typing: false,
          }),
        );
      });
    });

    it('should send error response when API fails', async () => {
      vi.mocked(await import('ugly-app/server')).searchVectors = vi.fn().mockRejectedValue(new Error('Search failed'));

      const handler = createAiChatHandler(() => mockDb);

      mockWs.send.mockClear();

      handler(mockWs as any, userId, {
        type: 'conv:ai-message',
        text: 'Hello error',
        conversationId: 'conv-error',
      });

      await vi.waitFor(
        () => {
          expect(mockWs.send).toHaveBeenCalledWith(
            JSON.stringify({
              type: 'conv:ai-response',
              conversationId: 'conv-error',
              text: 'Sorry, an error occurred while processing your request.',
              error: true,
            }),
          );
        },
        { timeout: 3000 },
      );
    });
  });
});
