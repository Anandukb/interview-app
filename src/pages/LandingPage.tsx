import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { fetchQuestionIndex, fetchQuestionOfTheDay } from '../lib/publicQuestions';
import { useAsync } from '../lib/useAsync';
import { useDone } from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import { usePlatforms } from '../lib/useTrackName';
import { useTyping } from '../lib/useTyping';
import { FORMATS, trackIcon } from '../lib/tracks';
import { EASE_OUT, revealOnScroll, spring } from '../lib/motion';
import { buttonClass } from '../lib/buttonClass';
import { cn } from '../lib/cn';
import { PageShell } from '../components/PageShell';
import { PageNav } from '../components/PageNav';
import { LoadError, ListSkeleton } from '../components/TrackHeader';
import { LiveEditor } from '../components/LiveEditor';
import { Concepts } from '../components/Concepts';
import { OneIdea } from '../components/OneIdea';
import { OutputChallenge } from '../components/OutputChallenge';
import { TrackList, type TrackSummary } from '../components/TrackList';
import { TransitionLink } from '../components/TransitionLink';

const NAV_LINK = 'px-2 text-sm text-fg-muted transition-colors hover:text-fg';

const LandingPage = () => {
  const { data: platforms, loading, error } = usePlatforms();
  const index = useAsync('index', fetchQuestionIndex);
  const daily = useAsync('daily', fetchQuestionOfTheDay);
  const done = useDone();
  usePageTitle();

  const questions = index.data ?? [];
  const waiting = loading || index.loading || (platforms.length === 0 && !error);
  const dailyTrack = platforms.find((p) => String(p.id) === daily.data?.platformId);
  const tracks: TrackSummary[] = waiting ? [] : platforms
    .map((p) => {
      const own = questions.filter((q) => q.platformId === String(p.id));
      return {
        key: p.key,
        name: p.Name,
        total: own.length,
        done: own.filter((q) => done.has(q.id)).length,
        counts: FORMATS.map((f) => own.filter((q) => q.kind === f.kind).length),
      };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <PageShell
      nav={
        <PageNav
          actions={
            <>
              <a href="#today" className={cn(NAV_LINK, 'hidden sm:block')}>Today's question</a>
              <a href="#concepts" className={cn(NAV_LINK, 'hidden sm:block')}>Watch code run</a>
              <a href="#tracks" className={cn(NAV_LINK, 'hidden sm:block')}>All tracks</a>
              <TransitionLink to="/admin/login" className={NAV_LINK}>Admin</TransitionLink>
            </>
          }
        />
      }
      hero={<Hero tracks={tracks} waiting={waiting} total={questions.length} />}
      className="!pt-20 sm:!pt-28"
    >
      <motion.section {...revealOnScroll} id="today" aria-labelledby="today-title" className="scroll-mt-24">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 id="today-title" className="text-3xl font-extrabold sm:text-5xl">Try today's question</h2>
            <p className="mt-3 text-base text-fg-muted">Pick an answer and see what the code logs. A new one every day.</p>
          </div>
          {dailyTrack && (
            <TransitionLink to={`/${dailyTrack.key}/output-prediction`} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
              More {dailyTrack.Name}
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </TransitionLink>
          )}
        </div>
        {daily.data ? (
          <OutputChallenge key={daily.data.id} question={daily.data} language={dailyTrack?.key} featured />
        ) : daily.loading ? (
          <div className="skeleton h-80 rounded-3xl" />
        ) : (
          <p className="rounded-2xl border border-border bg-surface px-4 py-6 text-sm text-fg-muted">
            Today's question couldn't be loaded. The tracks below still work.
          </p>
        )}
      </motion.section>

      <motion.section {...revealOnScroll} id="concepts" aria-labelledby="concepts-title" className="mt-24 scroll-mt-24 sm:mt-32">
        <h2 id="concepts-title" className="text-3xl font-extrabold sm:text-5xl">Watch code run, step by step</h2>
        <p className="mb-6 mt-3 max-w-2xl text-base text-fg-muted">
          Six topics that are easier to see than to read about. Pause or go back whenever you like.
        </p>
        <Concepts />
      </motion.section>

      <motion.section {...revealOnScroll} aria-labelledby="idea-title" className="mt-24 sm:mt-32">
        <h2 id="idea-title" className="text-3xl font-extrabold sm:text-5xl">One idea, three ways to be asked</h2>
        <p className="mb-8 mt-3 max-w-2xl text-base text-fg-muted sm:mb-10">
          Interviewers come at the same topic from different sides, so you practise each one.
        </p>
        <OneIdea />
      </motion.section>

      <section id="tracks" aria-labelledby="tracks-title" className="mt-24 scroll-mt-24 sm:mt-32">
        <motion.h2 {...revealOnScroll} id="tracks-title" className="mb-8 text-3xl font-extrabold sm:text-5xl">All tracks</motion.h2>
        {error ? <LoadError message={error} /> : waiting ? <ListSkeleton rows={7} /> : <TrackList tracks={tracks} />}
      </section>
    </PageShell>
  );
};

const Hero = ({ tracks, waiting, total }: { tracks: TrackSummary[]; waiting: boolean; total: number }) => {
  const [picked, setPicked] = useState<string>();
  // Back to whatever they were working on, or the biggest track.
  const suggested = tracks.reduce<TrackSummary | undefined>((best, t) => (!best || t.done > best.done ? t : best), undefined);
  const track = tracks.find((t) => t.key === picked) ?? suggested;
  const subject = picked && track ? track.name : 'frontend';

  return (
    <section className="flex items-center bg-brand-soft lg:min-h-[min(calc(100svh-3.5rem),75rem)] dark:bg-bg-deep">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-14 3xl:max-w-[96rem] 3xl:gap-24">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE_OUT }} className="min-w-0">
          <h1 className="text-[clamp(2.6rem,5.2vw,4.75rem)] font-extrabold leading-[1.02] tracking-[-0.04em] 3xl:text-[clamp(5rem,4.6vw,6.5rem)]">
            <span className="sr-only">Get ready for your {subject} interview</span>
            <span aria-hidden>
              Get ready for your <TypedWord key={subject} text={subject} /> interview
            </span>
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg text-fg-muted 3xl:mt-7 3xl:text-2xl">
            {total > 0 ? `${total} questions` : 'Questions'} with answers, and code you can run in your browser. Free, no account needed.
          </p>

          <fieldset className="mt-8 3xl:mt-10">
            <legend className="mb-3 text-base font-semibold 3xl:text-xl">What are you preparing for?</legend>
            {waiting ? (
              <div className="skeleton h-24 max-w-lg rounded-xl" />
            ) : (
              <div className="flex max-w-xl flex-wrap gap-2 3xl:max-w-3xl 3xl:gap-3">
                {tracks.map((t) => {
                  const selected = t.key === track?.key;
                  return (
                    <label
                      key={t.key}
                      className={cn(
                        'relative isolate flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-[15px] font-medium transition-[color,border-color,scale] active:scale-95 3xl:h-13 3xl:px-4.5 3xl:text-lg',
                        'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                        selected ? 'border-brand text-brand-fg' : 'border-border-strong bg-surface hover:border-brand'
                      )}
                    >
                      <input type="radio" name="track" value={t.key} checked={selected} onChange={() => setPicked(t.key)} className="sr-only" />
                      {selected && <motion.span layoutId="picked-track" transition={spring} className="absolute -inset-px -z-10 rounded-xl bg-brand" />}
                      {trackIcon(t.key)}
                      {t.name}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          <div className="mt-7 flex min-h-12 flex-wrap items-center gap-x-5 gap-y-3 3xl:mt-10">
            {track ? (
              <>
                <TransitionLink to={`/${track.key}`} className={cn(buttonClass({ size: 'lg' }), 'group 3xl:h-14 3xl:px-7 3xl:text-lg')}>
                  {track.done > 0 ? 'Continue' : 'Start'} {track.name}
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </TransitionLink>
                {track.total > 0 && (
                  <span className="text-[15px] text-fg-muted 3xl:text-lg">
                    {track.done > 0 ? `${track.done} of ${track.total} finished` : `${track.total} questions`}
                  </span>
                )}
              </>
            ) : (
              <a href="#today" className={buttonClass({ size: 'lg' })}>Try today's question</a>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: EASE_OUT }}
          className="min-w-0"
        >
          <LiveEditor track={track?.key ?? 'react'} />
        </motion.div>
      </div>
    </section>
  );
};

/** On its own line, so the headline keeps its shape whatever the word. */
const TypedWord = ({ text }: { text: string }) => {
  const typed = useTyping(text.length, { perSecond: 16 });
  return (
    <span className="relative block w-fit whitespace-nowrap text-brand">
      {text.slice(0, typed)}
      <span className="caret !h-[0.95em] !w-[0.06em]" />
      <span className="opacity-0">{text.slice(typed)}</span>
    </span>
  );
};

export default LandingPage;
