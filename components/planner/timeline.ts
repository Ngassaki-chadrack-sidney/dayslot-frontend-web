/** Calculs purs de la Timebox. Toutes les valeurs sont en minutes. */

export type Interval = { start: number; duration: number };

/** Durée minimale dessinée à l'écran : deux blocs plus courts se gênent quand même. */
export const MIN_BLOCK_MINUTES = 15;

/**
 * Répartit les blocs qui se chevauchent en colonnes côte à côte.
 * `items` doit être trié par heure de début.
 */
export function layoutColumns<T extends Interval>(items: T[]) {
  const placed: { item: T; column: number; columns: number }[] = [];
  let group: typeof placed = [];
  let columnEnds: number[] = [];
  let groupEnd = 0;

  function closeGroup() {
    for (const entry of group) {
      entry.columns = columnEnds.length;
    }
    group = [];
    columnEnds = [];
  }

  for (const item of items) {
    const end = item.start + Math.max(item.duration, MIN_BLOCK_MINUTES);
    if (group.length > 0 && item.start >= groupEnd) {
      closeGroup();
    }

    let column = columnEnds.findIndex((columnEnd) => columnEnd <= item.start);
    if (column === -1) {
      column = columnEnds.length;
    }
    columnEnds[column] = end;
    groupEnd = group.length === 0 ? end : Math.max(groupEnd, end);

    const entry = { item, column, columns: 1 };
    group.push(entry);
    placed.push(entry);
  }

  closeGroup();
  return placed;
}

/**
 * Premier créneau libre entre `from` et `until`, aligné sur `step`.
 * Retourne `null` quand rien n'est assez long : on ne force jamais un chevauchement.
 */
export function findFreeSlot({
  busy,
  duration,
  from,
  until,
  step = 15,
}: {
  busy: Interval[];
  duration: number;
  from: number;
  until: number;
  step?: number;
}) {
  const sorted = [...busy].sort((a, b) => a.start - b.start);
  let start = Math.ceil(from / step) * step;

  for (const slot of sorted) {
    const end = slot.start + slot.duration;
    if (start < end && start + duration > slot.start) {
      start = Math.ceil(end / step) * step;
    }
  }

  return start + duration <= until ? start : null;
}
