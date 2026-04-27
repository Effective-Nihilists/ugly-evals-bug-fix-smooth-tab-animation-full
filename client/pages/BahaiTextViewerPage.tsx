import { BahaiTextViewer } from './BahaiTextViewer';

export default function BahaiTextViewerPage(params: { path?: string; charStart?: string; charEnd?: string }) {
  const fileId = params.path ?? '';
  const charStart = params.charStart ? parseInt(params.charStart, 10) : undefined;
  const charEnd = params.charEnd ? parseInt(params.charEnd, 10) : undefined;

  if (!fileId) {
    return <div style={{ padding: 32 }}>No file specified</div>;
  }

  return <BahaiTextViewer fileId={fileId} {...(charStart !== undefined ? { charStart } : {})} {...(charEnd !== undefined ? { charEnd } : {})} />;
}
