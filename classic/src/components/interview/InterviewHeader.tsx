import '@/content/i18n/en.register';
import { useT } from '@/i18n/react';

export default function InterviewHeader() {
  const k = useT().interview;
  return (
    <header className="iv-head">
      <p className="iv-eyebrow">{k.eyebrow}</p>
      <h1 className="iv-title">{k.title}</h1>
      <p className="iv-lead">{k.lead}</p>
      <p className="iv-note" lang="en">{k.note}</p>
    </header>
  );
}
