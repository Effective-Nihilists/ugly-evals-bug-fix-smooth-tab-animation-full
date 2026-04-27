import { useEffect, useState } from 'react';
import { PageLayout, View, Button, Loading, ScrollView, useApp } from 'ugly-app/client';
import { MdastViewer } from 'ugly-app/markdown/client';
import { ChevronLeft } from 'lucide-react';

interface FileData {
  _id: string;
  title: string;
  text?: string;
  markdown?: string;
  tags?: string[];
  bookMetadata?: {
    authorId?: string;
    category?: string;
  };
}

const authorLabels: Record<string, string> = {
  bahaullah: "Baha\u2019u\u2019llah",
  bab: "The B\u00e1b",
  abdulbaha: "\u2018Abdu\u2019l-Bah\u00e1",
  shoghieffendi: "Shoghi Effendi",
  uhj: "Universal House of Justice",
};

export function BahaiTextViewer({ fileId, charStart, charEnd }: { fileId: string; charStart?: number; charEnd?: number }) {
  const { socket } = useApp();
  const [file, setFile] = useState<FileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(800);

  useEffect(() => {
    if (!fileId) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (socket as any).getDoc('file', fileId)
      .then((doc: FileData | null) => {
        if (doc) setFile(doc);
        else setError('This text could not be found.');
      })
      .catch((err: Error) => { setError(err.message); })
      .finally(() => { setLoading(false); });
  }, [fileId, socket]);

  if (loading) {
    return (
      <PageLayout>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 48 }}>
          <Loading />
        </View>
      </PageLayout>
    );
  }

  if (error || !file) {
    return (
      <PageLayout>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 48, gap: 16 }}>
          <p style={{ fontSize: 15, color: '#9c9488', fontFamily: "'Source Sans 3', sans-serif" }}>{error ?? 'Text not found'}</p>
          <Button onClick={() => { window.history.back(); }}>Return</Button>
        </View>
      </PageLayout>
    );
  }

  const content = file.markdown ?? file.text ?? '';
  const authorId = file.bookMetadata?.authorId;
  const authorName = authorId ? (authorLabels[authorId] ?? authorId) : null;

  return (
    <PageLayout>
      <ScrollView>
        <div
          ref={(el) => { if (el) setContainerWidth(el.clientWidth); }}
          style={{
            maxWidth: 680,
            margin: '0 auto',
            padding: '40px 24px 80px',
          }}
        >
          {/* Back link */}
          <button
            onClick={() => { window.history.back(); }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#9c9488', fontSize: 13, fontFamily: "'Source Sans 3', sans-serif",
              padding: 0, marginBottom: 24,
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#6b2c3e'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#9c9488'; }}
          >
            <ChevronLeft size={14} />
            Back
          </button>

          {/* Title */}
          <h1 style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: 28,
            fontWeight: 600,
            color: '#2c2418',
            lineHeight: 1.25,
            marginBottom: 8,
          }}>
            {file.title}
          </h1>

          {/* Author */}
          {authorName && (
            <p style={{
              fontSize: 14,
              color: '#6b2c3e',
              fontFamily: "'Source Sans 3', sans-serif",
              fontWeight: 500,
              marginBottom: 32,
              letterSpacing: '0.01em',
            }}>
              {authorName}
            </p>
          )}

          {/* Divider */}
          <div style={{
            width: 40, height: 1,
            background: 'linear-gradient(90deg, #b8860b, transparent)',
            marginBottom: 32,
          }} />

          {/* Content */}
          <div style={{ lineHeight: 1.85, fontSize: 16, color: '#2c2418' }}>
            <MdastViewer
              markdown={content}
              width={Math.min(containerWidth, 680) - 48}
              {...(charStart !== undefined ? { priorityOffset: charStart, scrollToView: true } : {})}
            />
          </div>
        </div>
      </ScrollView>
    </PageLayout>
  );
}

export default BahaiTextViewer;
