import { SeeScripture } from "../shared/SeeScripture";
import { PageHeading } from "../shared/PageHeading";
import { ShareLinkButton } from "../shared/ShareLinkButton";
import { ContextualLink } from "../shared/ContextualLink";
import { Suspense, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { lazyGame } from "../games/lazyGame";
import { dailyPsalm, dailyPsalmStart } from "../shared/scripture/daily-date";
import { dailyEdition, dailyEditions, readDailyEdition, rememberDailyEdition, type DailyEdition } from "../shared/scripture/daily-edition";
import { useDailyDate } from "../shared/scripture/useDailyDate";
import { devotionalPlan, devotionalSearch, type DevotionalPlan } from "../shared/scripture/devotional";
import { DailyDatePicker } from "../shared/scripture/DailyDatePicker";
import { dailyReadingDate } from "../shared/scripture/daily-navigation";
import { missionObjectives, type missionPaths } from "../shared/mission";
import { NavigationIcon } from "../shared/NavigationIcon";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";
import type { LocatedVerse } from "../shared/scripture/lookup";
import {
  getDailyVerse, previewReaderHref, scripturePreviewEnabled,
} from "../shared/scripture/preview";
import type { Reading } from "../shared/scripture/preview";

const readerPath = requireDestinationUrl(currentSiteMap, "immersive-bible");
const psalmStartLabel = new Date(dailyPsalmStart).toLocaleDateString("en-US", {
  timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
});
const Scriptle = lazyGame(() => import("../games/Scriptle").then(module => module.Scriptle));

function DailyScriptle({ date }: { date: string }) {
  const board = useRef<HTMLDivElement>(null);
  const [loadGame, setLoadGame] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (loadGame || !board.current) return;
    // Start as the heading comes into view, then keep the game mounted while reading.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setLoadGame(true);
    }, { rootMargin: "0px 0px 40px" });
    observer.observe(board.current);
    return () => observer.disconnect();
  }, [loadGame]);

  const preview = <div className="daily-game-preview">
    {loadGame && <span role="status">Loading Scriptle…</span>}
  </div>;
  // Keep the section in the tab order while Suspense is replacing the preview.
  return <section className="daily-scriptle" aria-labelledby="daily-scriptle-title"
    tabIndex={0} onFocus={loadGame ? undefined : () => setLoadGame(true)}>
    <h2 id="daily-scriptle-title"><NavigationIcon name="gamepad" /> Daily Scriptle</h2>
    <div id="daily-game" ref={board}>
      {loadGame ? <Suspense fallback={preview}>
        <Scriptle embeddedDate={date} />
      </Suspense> : preview}
    </div>
  </section>;
}

function DevotionalReadings({ plan }: { plan: DevotionalPlan }) {
  const { references, chapters, providers } = plan;
  const search = references.join("; ").replaceAll("–", "-");
  const gateway = new URLSearchParams({ search, version: providers.gateway });
  const blueLetterBible = new URLSearchParams({ mvText: search, t: providers.blueLetter });

  return (
    <>
      <div className="daily-passages" role="group" aria-label="Devotional passages">
        {references.map(reference =>
          <DailyPassage key={reference} reference={reference} edition={plan.edition} />)}
      </div>
      {plan.notice && <p role="status">{plan.notice}</p>}
      <details className="daily-reader-options">
        <summary>Read in another app</summary>
        <div>
          {plan.edition !== "kjv" && providers.gateway === "KJV" &&
            <small>Links use KJV where the selected edition is unavailable.</small>}
          <a href={`https://www.biblegateway.com/passage/?${gateway}`}>Read all in Bible Gateway ({providers.gateway})</a>
          <a href={`https://www.blueletterbible.org/tools/MultiVerse.cfm?${blueLetterBible}`}>Read all in Blue Letter Bible ({providers.blueLetter})</a>
          <details>
            <summary>Read in YouVersion ({providers.youVersion.code})</summary>
            <ul>
              {chapters.map(({ reference, youVersion }) => (
                <li key={reference}><a href={youVersion}>{reference}</a></li>
              ))}
            </ul>
          </details>
        </div>
      </details>
    </>
  );
}

function DailyPassage({ reference, edition }: { reference: string; edition: DailyEdition }) {
  return (
    <SeeScripture source={reference} edition={edition.toUpperCase()} label="Read" variant="compact">
      <NavigationIcon name="bible" />
      <span>{reference}</span>
    </SeeScripture>
  );
}

type DailyReading = {
  key: string;
  selection?: { id: string; reference: string };
  verse: Reading<LocatedVerse>;
};

function useDailyVerse(date: string | null, edition: DailyEdition, attempt: number) {
  const [reading, setReading] = useState<DailyReading | null>(null);
  const key = [date, edition, attempt].join("/");
  useEffect(() => {
    if (!scripturePreviewEnabled || !date) return;
    let current = true;
    void getDailyVerse(date.slice(5), edition).then(result => {
      if (current) setReading(result ? { key, ...result } : { key, verse: { status: "unavailable" } });
    }).catch(() => {
      if (current) setReading({ key, verse: { status: "error" } });
    });
    return () => { current = false; };
  }, [date, edition, key]);
  return reading?.key === key ? reading : undefined;
}

// Constrain each set of links to destinations offered on its mission hub.
const featured: { [Id in keyof typeof missionPaths]: readonly (typeof missionPaths)[Id][number]["destinations"][number][] } = {
  find: ["start-here", "beliefs", "find-church"],
  grow: ["bible", "tools", "games"],
  build: ["shk-social", "involvement", "contact-feedback"],
};

const nextSteps = missionObjectives.map(({ id, label }) => {
  const links = featured[id]
    .map(key => {
      const destination = currentSiteMap.find(item => item.id === key);
      if (!destination?.url) throw new Error("Missing Daily link " + key);
      return { name: destination.name, url: destination.url };
    });
  return { label, url: requireDestinationUrl(currentSiteMap, id), links };
});

export default function Daily() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const today = useDailyDate();
  const date = today && dailyReadingDate(new URLSearchParams(search).get("date"), today);

  function chooseDate(day: string) {
    const params = new URLSearchParams(search);
    if (day === today) params.delete("date");
    else params.set("date", day);
    // One history entry lets Back return to the page that opened Daily.
    void navigate({ pathname, search: params.toString() }, { replace: true, preventScrollReset: true, state });
  }

  const dateKey = date?.slice(5);
  const psalm = date ? dailyPsalm(date) : null;
  const [month, day] = dateKey?.split("-").map(Number) ?? [];
  const [edition, setEdition] = useState(readDailyEdition);
  const [attempt, setAttempt] = useState(0);
  const readings = useDailyVerse(date, edition, attempt);
  const verse = readings?.verse;
  const verseReference = readings?.selection?.reference ?? `Chapter ${month}, verse ${day}`;
  const verseHref = verse?.status === "ready" && readings?.selection
    ? previewReaderHref(verse.value.edition, { kind: "verse", reference: readings.selection.id }) : null;
  const plan = date ? devotionalPlan(date, edition) : undefined;
  const dailyShare = plan && {
    path: pathname + "?date=" + plan.date,
    title: "Daily · " + plan.label + ", " + plan.date.slice(0, 4),
  };
  const devotionalTitle = plan?.day ? `Bible in a Year · Day ${plan.day}` : "Bible in a Year";
  const retry = () => setAttempt((current) => current + 1);

  return (
    <article className="content-page" data-content-width="narrow">
      <title>Daily | Seeking His Kingdom</title>
      <PageHeading share={dailyShare ?? true}>Daily</PageHeading>
      {today && date && <DailyDatePicker date={date} today={today} onChange={chooseDate} />}
      <div className="content-page__panel daily-panel">
        <div className="daily-verse-header">
          <h2>Daily Verse</h2>
          {date && scripturePreviewEnabled && <label className="daily-translation" title={dailyEditions[edition]}>
            <span aria-hidden="true">{edition.toUpperCase()}</span><NavigationIcon name="chevron" />
            <select aria-label="Daily translation" value={edition} onChange={event => {
              const next = dailyEdition(event.currentTarget.value);
              setEdition(next);
              rememberDailyEdition(next);
            }}>
              {Object.entries(dailyEditions).map(([id, name]) =>
                <option key={id} value={id}>{id.toUpperCase()} · {name}</option>)}
            </select>
          </label>}
        </div>
        {dateKey && (
          <p className="daily-reference">
            {verseHref
              ? <ContextualLink className="daily-read" to={verseHref} aria-label={`Read ${verseReference} in context`}>
                  {verseReference}<NavigationIcon name="chevron" />
                </ContextualLink>
              : <strong>{verseReference}</strong>}
          </p>
        )}
        <div aria-live="polite">
          {verse?.status === "ready" ? <blockquote className="content-page__scripture">{verse.value.verse.text}</blockquote>
            : verse?.status === "error" ? <><p>This verse could not be loaded.</p><button type="button" onClick={retry}>Retry verse</button></>
            : verse?.status === "unavailable" && !readings?.selection ? <p>No Daily Verse is selected for this date.</p>
            : scripturePreviewEnabled && dateKey && (!verse || verse.status === "loading") ? <p>Loading verse…</p>
            : <p>Verse text is unavailable.</p>}
        </div>

        {day && <div className="daily-chapters" role="group" aria-label="Daily chapters">
          <div>
            <h2 id="daily-psalm">Daily Psalm</h2>
            {psalm ? <DailyPassage reference={`Psalm ${psalm}`} edition={edition} /> :
              <p className="daily-psalm-start">
                {today && today < dailyPsalmStart ? "Starts" : "Started"}{" "}
                <time dateTime={dailyPsalmStart}>{psalmStartLabel}</time>
              </p>}
          </div>
          <div>
            <h2 id="daily-proverb">Daily Proverb</h2>
            <DailyPassage reference={`Proverbs ${day}`} edition={edition} />
          </div>
        </div>}

        <section aria-labelledby="daily-devotional">
          <h2 id="daily-devotional">Daily Devotional</h2>
          <h3>
            {plan && scripturePreviewEnabled
              ? <ContextualLink className="daily-read" to={readerPath + devotionalSearch(plan.date, plan.requested)}>
                  {devotionalTitle}
                </ContextualLink>
              : devotionalTitle}
          </h3>
          {plan?.day && <DevotionalReadings plan={plan} />}
          {dateKey === "02-29" && <p>February 29 is a catch-up day.</p>}
        </section>

        {date && scripturePreviewEnabled && <DailyScriptle date={date} />}

        <section aria-labelledby="daily-next-steps">
          <h2 id="daily-next-steps">Next Steps</h2>
          {dailyShare && <ShareLinkButton {...dailyShare}
            label={date === today ? "Share today’s readings with a friend" : "Share these readings with a friend"} />}
          <div className="daily-next-steps">
            {nextSteps.map(({ label, url, links }) => <div key={url}>
              <h3><ContextualLink to={url}>{label}<NavigationIcon name="chevron" /></ContextualLink></h3>
              <ul>
                {links.map(link => <li key={link.url}><ContextualLink to={link.url}>{link.name}</ContextualLink></li>)}
              </ul>
            </div>)}
          </div>
        </section>
      </div>
    </article>
  );
}
