import { useT } from '@/i18n/react';
import type { InterviewQuestion } from '../../content/interview';

interface Props {
  question: InterviewQuestion | null;
  onNext?: () => void;
  onPrev?: () => void;
}

export default function InterviewDetailPane({ question, onNext, onPrev }: Props) {
  const k = useT().interview;
  if (!question) {
    return (
      <section className="iv-detail iv-detail--empty" aria-label={k.answer}>
        <h2 className="iv-detail__h">{k.pickTitle}</h2>
        <p className="iv-detail__p">{k.pickText}</p>
      </section>
    );
  }
  return (
    <section className="iv-detail" aria-labelledby="iv-answer-h">
      <p className="iv-card__meta">
        {question.category} · {k.topics[question.title] ?? question.title}
      </p>
      <h2 id="iv-answer-h" className="iv-detail__h" lang="en">
        {question.question}
      </h2>
      <p className="iv-detail__p" lang="en">{question.answer}</p>
      {question.context && (
        <pre className="iv-code">
          <code>{question.context}</code>
        </pre>
      )}
      <ul className="iv-tags" aria-label={k.tags}>
        {question.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="iv-nav">
        <button type="button" className="btn btn--secondary" onClick={onPrev} disabled={!onPrev}>
          {k.prev}
        </button>
        <button type="button" className="btn btn--secondary" onClick={onNext} disabled={!onNext}>
          {k.next}
        </button>
      </div>
    </section>
  );
}
