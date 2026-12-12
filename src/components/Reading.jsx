import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import SectionWrapper from './SectionWrapper';
import './Library.css';

const previewCount = 5;
const number = i => String(i + 1).padStart(2, '0');

function Bookshelf({ books, zh }) {
  const [selected, setSelected] = useState(0);
  const current = books[selected] ?? books[0];
  if (!current) return null;

  return (
    <div className="library-books">
      <h3 className="library-label" id="library-books-title">
        {zh ? '文学与生活' : 'Books & perspectives'}
      </h3>
      <fieldset className="library-shelf" aria-labelledby="library-books-title">
        {books.map((book, i) => (
          <label key={i} className="library-volume">
            <input type="radio" name="bookshelf" value={i} checked={current === book}
              onChange={() => setSelected(i)} aria-label={book.en + ', ' + book.author} />
            <span className="library-binding" aria-hidden="true">
              <span>{number(i)}</span>
              <span className="library-spine">{book.en}</span>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth=".65" />
                <ellipse cx="11" cy="11" rx="10.5" ry="3.25" transform={`rotate(${-24 + i * 36} 11 11)`} stroke="currentColor" strokeWidth=".8" />
                <circle cx="11" cy="11" r="1.4" fill="currentColor" />
              </svg>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="library-caption" aria-live="polite" aria-atomic="true">
        <h4>{current.en}</h4>
        <p>{current.author}</p>
      </div>
    </div>
  );
}

function Titles({ papers, start = 0 }) {
  return (
    <ol className="library-titles" start={start + 1}>
      {papers.map((paper, index) => (
        <li key={paper}>
          <span aria-hidden="true">{number(start + index)}</span>
          <cite lang="en">{paper}</cite>
        </li>
      ))}
    </ol>
  );
}

export default function Reading() {
  const { t, i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  const papers = t('papers.items', { returnObjects: true });
  const books = t('books.items', { returnObjects: true });
  const remaining = papers.length - previewCount;

  return (
    <SectionWrapper id="reading" title={zh ? '正在阅读' : 'On my reading desk'}
      subtitle={zh ? '研究中的问题，以及研究之外的世界。' : 'Questions within research. Perspectives beyond it.'}>
      <div className="library">
        <div>
          <h3 className="library-label">{zh ? '论文与研究' : 'Papers & research'}</h3>
          <Titles papers={papers.slice(0, previewCount)} />
          {remaining > 0 && (
            <details className="library-more">
              <summary>
                <span>{zh ? `再看 ${remaining} 篇论文` : `Show ${remaining} more papers`}</span>
                <span>{zh ? '收起论文' : 'Show fewer papers'}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <Titles papers={papers.slice(previewCount)} start={previewCount} />
            </details>
          )}
        </div>
        <Bookshelf books={books} zh={zh} />
      </div>
    </SectionWrapper>
  );
}
