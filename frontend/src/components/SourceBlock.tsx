import type { SourceDetail } from '@/types';
import { BookOpen } from 'lucide-react';

interface SourceBlockProps {
  source: SourceDetail;
}

export function SourceBlock({ source }: SourceBlockProps) {
  return (
    <div className="print-plain mt-5 rounded-lg border-2 border-cardborder bg-white p-4">
      <p className="flex items-center gap-2 text-lg font-bold uppercase tracking-wide text-navy">
        <BookOpen className="h-6 w-6" aria-hidden="true" />
        Source
      </p>
      <dl className="mt-3 space-y-2 text-lg text-navy">
        <div>
          <dt className="font-bold inline">Code: </dt>
          <dd className="inline">{source.code}</dd>
        </div>
        <div>
          <dt className="font-bold inline">Section: </dt>
          <dd className="inline">{source.section}</dd>
        </div>
        <div>
          <dt className="font-bold inline">Citation: </dt>
          <dd className="inline">{source.citation}</dd>
        </div>
      </dl>
      {source.url && (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block min-h-[48px] rounded-lg border-2 border-navy bg-white px-5 py-2 text-lg font-bold text-navy underline decoration-2 underline-offset-4 hover:bg-card"
        >
          Read the source
        </a>
      )}
    </div>
  );
}
