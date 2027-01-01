import { useT } from '@/i18n/react';
import type { InterviewQuestion } from '../../content/interview';

interface Props {
  question: InterviewQuestion;
  isActive: boolean;
  index: number;
  onClick: () => void;
}

export default function InterviewCard({ question, isActive, index, onClick }: Props) {
  const topics = useT().interview.topics;
  return (
    <button type="button" className="iv-card" aria-pressed={isActive} onClick={onClick}>
      <span className="iv-card__n tabular" aria-hidden="true">
        {index + 1}
      </span>
      <span className="iv-card__body">
        <span className="iv-card__meta">
          {question.category} · {topics[question.title] ?? question.title}
        </span>
        <span className="iv-card__q" lang="en">{question.question}</span>
      </span>
    </button>
  );
}
