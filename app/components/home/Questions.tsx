import { memo } from 'react';

interface Question {
  question?: string;
  answer?: string;
}

export interface QuestionsData {
  title?: string;
  questions?: Question[];
  position?: number;
  [key: string]: unknown;
}

export interface QuestionsProps {
  data: QuestionsData;
}

/**
 * `questions` home block — a FAQ accordion.
 *
 * Uses native `<details>`/`<summary>` instead of the Twig checkbox hack: no
 * hidden inputs, keyboard and screen-reader behaviour for free. Styling:
 * `.tab` in `04-components/home-blocks.scss`.
 */
export const Questions = memo(function Questions({ data }: QuestionsProps) {
  const { title, questions = [] } = data;
  if (!questions.length) return null;

  return (
    <div className="container">
      {title && (
        <div className="s-block__title">
          <div className="right-side">
            <h2 className="section-title">{title}</h2>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:gap-6 grid-cols-1 lg:grid-cols-2">
        {questions.map((item, index) => (
          <details key={`${index}-${item.question ?? ''}`} className="tab group">
            <summary className="tab__label select-none">
              <p>{item.question}</p>
              <i className="group-hover:-translate-y-1 transition text-lg sicon-keyboard_arrow_down" />
            </summary>
            <div className="tab__content">
              <p>{item.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
});
