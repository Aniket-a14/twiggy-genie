import Link from 'next/link';
import { CounterFooter } from '@/components/counter/footer';
import { Perforation, RubberStamp, TornEdge } from '@/components/counter/paper-primitives';
import rawCredits from '@/lib/photo-credits.json';

interface PhotoCredit {
  file: string;
  dish: string;
  title: string;
  author: string;
  licence: string;
  licenceUrl: string;
  source: string;
}

const credits = rawCredits as PhotoCredit[];

export const metadata = {
  title: 'Photo Credits — Twiggy Genie',
  description: 'Attribution and licences for dish and cuisine photographs used on Twiggy Genie.',
};

export default function CreditsPage() {
  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      <header className="sticky top-0 z-40 border-b-2 border-counter-edge bg-counter-deep text-board-text">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-1.5 text-board-text sm:gap-2">
            <span className="border border-board-rate bg-stamp px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-thermal">
              KOT
            </span>
            <span className="font-display text-xl leading-none font-extrabold tracking-wide uppercase sm:text-2xl">
              Twiggy Genie
            </span>
          </Link>
          <Link
            href="/"
            className="whitespace-nowrap rounded-[2px] border border-board-text/45 bg-counter px-2.5 py-1.5 font-mono text-[11px] font-bold text-board-text hover:border-board-rate sm:px-3 sm:text-xs"
          >
            Back to counter
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-6 sm:px-6 sm:py-10">
        <div className="shadow-slip-lg">
          <TornEdge position="top" tone="thermal" />
          <article className="overflow-x-clip border-x border-ink/25 bg-thermal px-4 py-5 sm:px-8 sm:py-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-4">
              <div>
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink uppercase sm:text-4xl">
                  Photo Credits
                </h1>
                <p className="mt-0.5 font-mono text-xs text-muted">Counter file · Photo index</p>
              </div>
              <RubberStamp tone="ink" rotate="-3deg">
                {credits.length} {credits.length === 1 ? 'PRINT' : 'PRINTS'}
              </RubberStamp>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted">
              Every dish and cuisine photograph pinned to the counter is listed below with its
              author, licence and original source. Each photograph was cropped and resized to
              800×600 for this site.
            </p>

            <Perforation bleedClass="-mx-4 sm:-mx-8" />

            {credits.length === 0 ? (
              <div className="kraft-paper rounded-[2px] border border-dashed border-kraft-dark p-6 text-center">
                <p className="font-hand text-xl font-bold text-ink">No photo credits logged yet.</p>
                <p className="mt-1 font-mono text-xs text-ink/80">
                  Entries added to <code>apps/web/lib/photo-credits.json</code> appear here
                  automatically.
                </p>
              </div>
            ) : (
              <>
                {/* Phone view: crisp stacked ruled rows (no horizontal scroll) */}
                <ul className="divide-y divide-dashed divide-ink/30 font-mono text-xs sm:hidden">
                  {credits.map((entry) => (
                    <li key={entry.file} className="space-y-1 py-3 first:pt-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-bold text-ink">{entry.dish}</span>
                        <span className="text-[11px] text-muted">{entry.file}</span>
                      </div>
                      <p className="text-ink/90">{entry.title}</p>
                      <p className="text-[11px] text-muted">By {entry.author}</p>
                      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
                        {entry.licenceUrl ? (
                          <a
                            href={entry.licenceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-ballpoint underline underline-offset-2 hover:text-stamp"
                          >
                            {entry.licence}
                          </a>
                        ) : (
                          <span>{entry.licence}</span>
                        )}
                        {entry.source.startsWith('http') ? (
                          <a
                            href={entry.source}
                            target="_blank"
                            rel="noreferrer"
                            className="text-ballpoint underline underline-offset-2 hover:text-stamp"
                          >
                            Original
                          </a>
                        ) : (
                          <span>{entry.source}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Tablet / Desktop view: ruled counter ledger table */}
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead>
                      <tr className="border-b-2 border-ink text-ink">
                        <th className="py-2 pr-3 font-bold">Dish</th>
                        <th className="py-2 pr-3 font-bold">Title</th>
                        <th className="py-2 pr-3 font-bold">Author</th>
                        <th className="py-2 pr-3 font-bold">Licence</th>
                        <th className="py-2 font-bold">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dashed divide-ink/25">
                      {credits.map((entry) => (
                        <tr key={entry.file} className="align-top">
                          <td className="py-2.5 pr-3 font-bold text-ink">
                            {entry.dish}
                            <span className="block font-normal text-[11px] text-muted">
                              {entry.file}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 text-ink">{entry.title}</td>
                          <td className="py-2.5 pr-3 text-ink">{entry.author}</td>
                          <td className="py-2.5 pr-3">
                            {entry.licenceUrl ? (
                              <a
                                href={entry.licenceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-ballpoint underline underline-offset-2 hover:text-stamp"
                              >
                                {entry.licence}
                              </a>
                            ) : (
                              <span>{entry.licence}</span>
                            )}
                          </td>
                          <td className="py-2.5">
                            {entry.source.startsWith('http') ? (
                              <a
                                href={entry.source}
                                target="_blank"
                                rel="noreferrer"
                                className="text-ballpoint underline underline-offset-2 hover:text-stamp"
                              >
                                Original
                              </a>
                            ) : (
                              <span>{entry.source}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </article>
          <TornEdge position="bottom" tone="thermal" />
        </div>
      </main>

      <CounterFooter />
    </div>
  );
}
