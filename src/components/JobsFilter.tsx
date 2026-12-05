import { useMemo, useState } from 'react';

export type Job = {
  id: string;
  title: string;
  location: string;
  type: 'Full-time' | 'Contract' | 'Temporary';
  salary: string | null;
};

type Props = {
  jobs: Job[];
  resumeUrl: string;
  sample?: boolean;
};

const filters = ['All roles', 'Full-time', 'Contract', 'Temporary'] as const;
type Filter = (typeof filters)[number];

export default function JobsFilter({ jobs, resumeUrl, sample = false }: Props) {
  const [filter, setFilter] = useState<Filter>('All roles');
  const visible = useMemo(
    () => (filter === 'All roles' ? jobs : jobs.filter((job) => job.type === filter)),
    [jobs, filter],
  );

  return (
    <div>
      {jobs.length > 0 && (
        <div className="filters" role="group" aria-label="Filter openings by type">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              className="chip"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite">
        {visible.length === 0 ? (
          <div className="empty">
            <p className="eyebrow" style={{ margin: 0 }}>No openings today</p>
            <p className="h3" style={{ margin: 0 }}>Nothing is listed right now.</p>
            <p className="muted" style={{ margin: 0, maxWidth: '52ch' }}>
              New roles are added as clients brief us. Send your résumé and it reaches the consultants who handle your kind of work.
            </p>
            <a className="btn btn--solid" href={resumeUrl} rel="noopener">Post your résumé</a>
          </div>
        ) : (
          <ul className="mt-8 grid gap-3" style={{ listStyle: 'none', padding: 0 }}>
            {visible.map((job) => (
              <li key={job.id} className="rounded-[18px] border border-[var(--color-line)] p-5">
                {sample && (
                  <span className="inline-flex min-h-[28px] items-center rounded-full bg-[var(--color-lilac)] px-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.12em]">
                    Sample
                  </span>
                )}
                <p className="h3" style={{ margin: sample ? '0.5rem 0 0' : 0 }}>{job.title}</p>
                <p className="muted" style={{ margin: '0.35rem 0 0' }}>
                  {job.location} · {job.type}
                  {job.salary ? ` · ${job.salary}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
