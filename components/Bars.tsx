import { business, callLabel, content, has, draftsToCheck, live, openQuestionGroups, openQuestions, phoneHref, smsHref, textLabel, activeAnnouncement } from '@/lib/site';
import { Alert, Chat, Phone } from './Icons';

/** Always-visible call/text bar on phones (people with an emergency are on their phone). */
export function CallBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-dark/10 bg-paper/95 p-3 backdrop-blur sm:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className={`grid gap-2 ${smsHref ? 'grid-cols-[1.4fr_1fr]' : 'grid-cols-1'}`}>
        <a href={phoneHref} className="btn-action px-3"><Phone className="h-4 w-4" /> {callLabel}</a>
        {smsHref && <a href={smsHref} className="btn-ghost px-3"><Chat className="h-4 w-4" /> {textLabel}</a>}
      </div>
    </div>
  );
}

/** Announcement block: one line across the top until its end date. */
export function AnnouncementBar() {
  const a = activeAnnouncement();
  if (!a) return null;
  return (
    <div className="bg-highlight text-dark">
      <p className="wrap py-2 text-center text-sm font-semibold">
        {a.href ? <a href={a.href} className="underline underline-offset-2">{a.text}</a> : a.text}
      </p>
    </div>
  );
}

/** Preview only: lists owner questions still open, so nobody mistakes a placeholder for a fact. */
export function OwnerQuestionsNotice() {
  const n = openQuestions.length;
  const d = draftsToCheck.length;
  if (live || (n === 0 && d === 0)) return null;
  return (
    <div role="note" data-preview-notice className="border-b-2 border-dashed border-dark/40 bg-highlight text-dark">
      <details className="group wrap py-2 text-sm">
        <summary className="cursor-pointer select-none">
          <strong>
            Preview: {n ? `${n} owner question${n === 1 ? '' : 's'} still open` : 'no owner questions open'}
            {d ? ` · ${d} drafted text${d === 1 ? '' : 's'} to check` : ''}
          </strong>
          {n ? <>{' '}<span className="opacity-80">({openQuestionGroups.map(g => `${g.section} ${g.items.length}`).join(' · ')})</span></> : null}
          {' '}<span className="underline underline-offset-2 group-open:hidden">Show the list</span>
          <span className="hidden underline underline-offset-2 group-open:inline">Hide the list</span>
        </summary>
        {n ? <p className="mt-2 opacity-80">Each one shows on the page as ⟨to confirm: …⟩ until it is answered.</p> : null}
        {d ? <p className="mt-2 opacity-80">
          The design agent drafted {d} text{d === 1 ? '' : 's'} from the business details. They read like normal text on the page;
          the owner checks each one in Site Studio (Owner questions) before the site can go live.
        </p> : null}
        <div className="mt-2 gap-6 sm:columns-2 lg:columns-3">
          {openQuestionGroups.map(g => (
            <section key={g.section} className="mb-3 break-inside-avoid">
              <h2 className="font-bold">{g.section}</h2>
              <ol className="mt-1 space-y-0.5">
                {g.items.map(it => (
                  <li key={it.n} className="flex gap-2">
                    <span className="w-6 shrink-0 text-right font-semibold tabular-nums">{it.n}.</span>
                    <span>{it.question}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </details>
    </div>
  );
}

/** Emergency block: urgent-call strip under the header. */
export function EmergencyStrip() {
  if (!has('emergency') || !content.emergency) return null;
  return (
    <div className="bg-action text-white">
      <div className="wrap flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-2.5 text-sm font-semibold sm:text-[15px]">
        <span className="inline-flex items-center gap-2"><Alert className="h-4 w-4" /> {content.emergency.text}</span>
        <a href={phoneHref} className="inline-flex min-h-[44px] items-center px-1 underline underline-offset-2">{business.phone}</a>
      </div>
    </div>
  );
}
