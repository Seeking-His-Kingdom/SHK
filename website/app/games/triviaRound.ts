export type Choice = { id: string; label: string; aliases?: string[] };
export type Item = {
  id: string;
  format: "Multiple choice" | "True or false" | "Select multiple" | "Search";
  prompt: string;
  choices: Choice[];
  answers: string[];
  explanation: string;
  source: string;
  edition?: string;
  review: "test" | "pending" | "approved";
};
export type Mode = "Daily" | "Unlimited";

export function select(ids: string[], id: string, max: number) {
  if (ids.includes(id)) return ids.filter(value => value !== id);
  if (max === 1) return [id];
  return ids.length < max ? [...ids,id] : ids;
}
export function correct(item: Item, ids: string[]) {
  return ids.length === item.answers.length && item.answers.every(id => ids.includes(id));
}

function near(a: string, b: string) {
  if (b.startsWith(a)) return true;
  if (a.length < 4 || Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  if (a.length!==b.length) {
    const [short,long] = a.length<b.length ? [a,b] : [b,a];
    return short.slice(i)===long.slice(i+1);
  }
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}

export function findChoices(choices: Choice[], query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return choices.filter(choice => {
    const tokens = [choice.label,...choice.aliases??[]].join(" ").toLowerCase().split(/[^a-z0-9]+/);
    return terms.every(term => tokens.some(token => near(term,token)));
  });
}

export type Question = Item & {
  origin: "Template" | "AI" | "Human";
  edition: string;
  review: "pending" | "approved";
};

// The curated export determines which AI questions are eligible for this build.
export function playable(human: Question[], templates: Question[], ai: Question[]) {
  return [
    ...human.filter(item => item.origin === "Human" && item.review === "approved"),
    ...templates.filter(item => item.origin === "Template"),
    ...ai.filter(item => item.origin === "AI"),
  ];
}

export function dailySet<T extends Item>(pool: T[], day: number) {
  let seed = 73;
  function shuffle<U>(items: U[]) {
    for (let i = items.length - 1; i > 0; i--) {
      seed = (seed * 48271) % 2147483647;
      const j = seed % (i+1);
      [items[i], items[j]] = [items[j]!, items[i]!];
    }
    return items;
  }

  const cycle = shuffle([...pool]);
  if (cycle.length && cycle.length % 5 === 0) {
    // Deal each book across distinct days wherever possible. Shuffle the days
    // and the order within a round so nearby dates don't follow book order.
    const days = Array.from({ length: cycle.length / 5 }, (): T[] => []);
    const byBook = new Map<string, T[]>();
    for (const q of cycle) {
      const book = q.source.slice(0, q.source.lastIndexOf(" ")).replace(/^Psalm$/, "Psalms");
      if (!byBook.has(book)) byBook.set(book, []);
      byBook.get(book)!.push(q);
    }
    let index = 0;
    for (const group of byBook.values()) {
      for (const q of group) days[index++ % days.length]!.push(q);
    }
    days.forEach(shuffle);
    return shuffle(days)[((day % days.length) + days.length) % days.length]!;
  }

  // For a partial final day, continue into the next cycle without skipping questions.
  return Array.from({length: Math.min(cycle.length,5)}, (_,i) =>
    cycle[((day*5+i)%cycle.length+cycle.length)%cycle.length]!);
}

export function localDay(date: Date) {
  return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
}
