// server/vercel.ts
import { getRequestListener } from "@hono/node-server";

// src/server/libsql.ts
var toRecord = (values, columns) => {
  const record = {};
  columns.forEach((column, index) => {
    record[column] = values[index];
  });
  return record;
};

class LibsqlStatement {
  executor;
  sql;
  args;
  constructor(executor, sql, args = []) {
    this.executor = executor;
    this.sql = sql;
    this.args = args;
  }
  bind(...values) {
    return new LibsqlStatement(this.executor, this.sql, values);
  }
  async all() {
    const [values, columns] = await this.executor.execute({
      sql: this.sql,
      args: this.args
    });
    const results = values.map((row) => toRecord(row, columns));
    return { results };
  }
  async first() {
    const { results } = await this.all();
    return results[0] ?? null;
  }
  async run() {
    await this.executor.execute({ sql: this.sql, args: this.args });
    return { ok: true };
  }
}

class LibsqlDatabase {
  executor;
  constructor(executor) {
    this.executor = executor;
  }
  prepare(sql) {
    return new LibsqlStatement(this.executor, sql);
  }
  async batch(statements) {
    await this.executor.batch(statements.map((statement) => {
      const { sql, args } = statement;
      return { sql, args };
    }));
    return { ok: true };
  }
}
function databaseFromExecutor(executor) {
  return new LibsqlDatabase(executor);
}
function createLibsqlDatabase(url, authToken) {
  let clientPromise = null;
  const client = async () => {
    clientPromise ??= (url.startsWith("file:") ? import("@libsql/client") : import("@libsql/client/web")).then((module) => module.createClient({ url, authToken }));
    return clientPromise;
  };
  return databaseFromExecutor({
    async execute({ sql, args }) {
      const result = await (await client()).execute({ sql, args });
      const columns = result.columns;
      const values = result.rows.map((row) => columns.map((column) => row[column]));
      return [values, columns];
    },
    async batch(statements) {
      await (await client()).batch(statements.map(({ sql, args }) => ({ sql, args })), "write");
    }
  });
}

// src/worker/app.ts
import { isSameOriginRequest as isSameOriginRequest3 } from "@freebuff/auth";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

// src/shared/elo.ts
var ELO_MIN = 100;
var ELO_MAX = 1000;
var ELO_PER_SKILL = 100;
var DEFAULT_K_FACTOR = 32;
var MIN_K_FACTOR = 8;
var MAX_K_FACTOR = 64;
var RATING_FORMULA = 2;
var PLACEMENT_FORMULA = 3;
var FLAT_K_FORMULA = 4;
var SHORT_HANDED_FORMULA = 5;
var SHORT_HANDED_CREDIT = 200;
var STRENGTH_FORMULA = 6;
var CONSERVED_FORMULA = 7;
var PROVISIONAL_MATCHES = 5;
var PROVISIONAL_K_MULTIPLIER = 2;
var MAX_EVENTS = 1000;
var MAX_MATCH_PLAYERS = 10;
var MAX_MATCH_TEAMS = 8;
var MAX_DAMAGE = 1e5;
var PERFORMANCE_WEIGHT = 0.6;
var PERFORMANCE_TAU = 0.7;
var RANDOM_WEIGHT = 0.5;
var RANDOM_SWING = 200;
var clampElo = (value) => {
  if (!Number.isFinite(value))
    return ELO_MIN;
  return Math.min(ELO_MAX, Math.max(ELO_MIN, Math.round(value)));
};
var skillFromElo = (elo) => Math.min(10, Math.max(1, Math.round(clampElo(elo) / ELO_PER_SKILL)));
var TEAM_SIZE_BONUS = 0.05;
function teamSizeFactor(playerCount, referenceCount) {
  return 1 + TEAM_SIZE_BONUS * (playerCount - referenceCount);
}
function teamStrength(sum, playerCount, referenceCount) {
  return sum * teamSizeFactor(playerCount, referenceCount);
}
var isKFactor = (value) => typeof value === "number" && Number.isInteger(value) && value >= MIN_K_FACTOR && value <= MAX_K_FACTOR;
function provisionalK(baseK, matchesPlayed) {
  const k = isKFactor(baseK) ? baseK : DEFAULT_K_FACTOR;
  return matchesPlayed < PROVISIONAL_MATCHES ? Math.min(MAX_K_FACTOR, k * PROVISIONAL_K_MULTIPLIER) : k;
}
function expectationsFromStrengths(strengths) {
  if (strengths.length === 0)
    return [];
  if (strengths.length === 1)
    return [1];
  const versus = strengths.map((value, index) => strengths.map((other, otherIndex) => otherIndex === index ? 0 : 1 / (1 + 10 ** ((other - value) / 400))));
  const totals = versus.map((row) => row.reduce((sum, value) => sum + value, 0));
  const total = totals.reduce((sum, value) => sum + value, 0);
  if (!(total > 0))
    return strengths.map(() => 1 / strengths.length);
  return totals.map((value) => value / total);
}
function median(values) {
  if (values.length === 0)
    return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}
function placementScores(places) {
  const pairs = places.length * (places.length - 1) / 2;
  if (pairs === 0)
    return places.map(() => 0);
  return places.map((place, index) => {
    const taken = places.reduce((sum, other, otherIndex) => {
      if (otherIndex === index)
        return sum;
      if (place === other)
        return sum + 0.5;
      return sum + (place < other ? 1 : 0);
    }, 0);
    return taken / pairs;
  });
}
function isPlacement(places, teams) {
  return Array.isArray(places) && places.length === teams && places.every((place) => typeof place === "number" && Number.isInteger(place) && place >= 1 && place <= teams);
}
function eventFormula(payload) {
  if (payload.formula === CONSERVED_FORMULA)
    return CONSERVED_FORMULA;
  if (payload.formula === STRENGTH_FORMULA)
    return STRENGTH_FORMULA;
  if (payload.formula === SHORT_HANDED_FORMULA)
    return SHORT_HANDED_FORMULA;
  if (payload.formula === FLAT_K_FORMULA)
    return FLAT_K_FORMULA;
  if (payload.formula === PLACEMENT_FORMULA)
    return PLACEMENT_FORMULA;
  return payload.formula === RATING_FORMULA ? RATING_FORMULA : 1;
}
var usesProvisionalK = (formula) => formula === RATING_FORMULA || formula === PLACEMENT_FORMULA;
function priorMatchCounts(events) {
  const played = new Map;
  const counts = new Map;
  const ordered = [...events].sort((a, b) => a.position - b.position || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const event of ordered) {
    if (event.kind !== "match")
      continue;
    const priors = new Map;
    const seen = new Set;
    for (const team of event.payload.teams) {
      for (const player of team.players) {
        if (!player.tracked || seen.has(player.id))
          continue;
        seen.add(player.id);
        priors.set(player.id, played.get(player.id) ?? 0);
      }
    }
    counts.set(event.id, priors);
    for (const id of seen)
      played.set(id, (played.get(id) ?? 0) + 1);
  }
  return counts;
}
var UNRANKED_SEED = 500;
var projectedElo = (elo) => elo === 0 ? UNRANKED_SEED : clampElo(elo);
function knownAverage(teams, ratings, zeroSeed) {
  let total = 0;
  let count = 0;
  for (const team of teams) {
    for (const player of team.players) {
      if (!player.tracked)
        continue;
      const elo = ratings.get(player.id);
      if (elo === undefined)
        continue;
      total += elo === 0 ? zeroSeed : elo;
      count++;
    }
  }
  return count > 0 ? total / count : (ELO_MIN + ELO_MAX) / 2;
}
function estimateRandomElo(averageKnown, damagePerEnemy, trackedDamagePerEnemy) {
  if (damagePerEnemy <= 0)
    return clampElo(averageKnown - RANDOM_SWING);
  const factor = trackedDamagePerEnemy > 0 ? damagePerEnemy / trackedDamagePerEnemy : 1;
  const shift = RANDOM_SWING * Math.tanh(Math.log(Math.max(factor, 0.000001)) / PERFORMANCE_TAU);
  return clampElo(averageKnown + shift);
}
function settleExchange(players) {
  const changes = players.map(({ row, parts }) => {
    const raw = parts.k * (parts.result + parts.performance);
    const room = raw > 0 ? ELO_MAX - row.elo : row.elo - ELO_MIN;
    return { row, parts, raw, amount: Math.min(room, Math.abs(raw)), remainder: 0 };
  });
  const gains = changes.filter((entry) => entry.raw > 0);
  const losses = changes.filter((entry) => entry.raw < 0);
  const total = (side) => side.reduce((sum, entry) => sum + entry.amount, 0);
  const gained = total(gains);
  const lost = total(losses);
  const exchange = Math.min(gained, lost);
  const distribute = (side, available, sign) => {
    if (!available || !exchange)
      return;
    const stable = (value) => Math.round(value * 10000000000) / 10000000000;
    let left = Math.round(stable(exchange));
    for (const entry of side) {
      const share = stable(entry.amount * (exchange / available));
      const whole = Math.floor(share);
      if (whole)
        entry.row.delta = sign * whole;
      entry.remainder = stable(share - whole);
      left -= whole;
    }
    if (!left)
      return;
    side.sort((a, b) => b.remainder - a.remainder || sign * (a.row.elo - b.row.elo) || (a.row.id < b.row.id ? -1 : a.row.id === b.row.id ? 0 : 1));
    for (let i = 0;i < left; i++)
      side[i].row.delta += sign;
  };
  distribute(gains, gained, 1);
  distribute(losses, lost, -1);
  const updates = new Map;
  for (const { row, parts, raw } of changes) {
    row.eloAfter = row.elo + row.delta;
    const balance = row.delta - Math.round(raw);
    if (balance)
      parts.balance = balance;
    updates.set(row.id, row.eloAfter);
  }
  return updates;
}
function rateConserved(input, ratings, k, averageKnown, damagePerEnemy, referenceCount) {
  const participants = [];
  const estimate = clampElo(averageKnown);
  const teams = input.teams.map((team, index) => ({
    players: team.players.map((player, slot) => {
      const prior = player.tracked ? ratings.get(player.id) : undefined;
      const elo = projectedElo(prior ?? estimate);
      const row = {
        ...player,
        id: player.tracked ? player.id : null,
        elo,
        eloBefore: elo,
        eloAfter: elo,
        delta: 0
      };
      if (player.tracked) {
        const parts = { winShare: 0, result: 0, performance: 0, k };
        row.breakdown = parts;
        participants.push({ row, parts, rate: damagePerEnemy[index][slot] });
      }
      return row;
    })
  }));
  const expected = expectationsFromStrengths(teams.map(({ players }) => teamStrength(players.reduce((sum, p) => sum + p.elo, 0), players.length, referenceCount)));
  let sum = 0;
  teams.forEach((team, index) => {
    const share = expected[index];
    for (const player of team.players) {
      if (!player.breakdown)
        continue;
      player.breakdown.winShare = share;
      player.breakdown.result = (index === input.winner ? 1 : 0) - share;
      sum += player.breakdown.result;
    }
  });
  const n = participants.length;
  for (let i = 0;i < n; i++) {
    const a = participants[i];
    a.parts.result -= sum / n;
    if (n === 1) {
      a.parts.unrated = true;
      if (ratings.get(a.row.id) === 0)
        a.row.elo = a.row.eloBefore = 0;
    }
    for (let j = i + 1;j < n; j++) {
      const b = participants[j];
      if (a.rate + b.rate === 0)
        continue;
      const actual = a.rate / (a.rate + b.rate);
      const predicted = a.row.elo / (a.row.elo + b.row.elo);
      const credit = PERFORMANCE_WEIGHT * (actual - predicted) / (n - 1);
      a.parts.performance += credit;
      b.parts.performance -= credit;
    }
  }
  return {
    result: { teams, expected, winner: input.winner },
    updates: settleExchange(participants)
  };
}
function rateMatch(input, ratings, kFactor, options = {}) {
  const teams = input.teams;
  const updates = new Map;
  const formula = options.formula ?? input.formula ?? CONSERVED_FORMULA;
  const priorMatches = options.priorMatches;
  if (teams.length < 2 || teams.length > MAX_MATCH_TEAMS || teams.some((team) => team.players.length === 0) || !Number.isInteger(input.winner) || input.winner < 0 || input.winner >= teams.length)
    return { result: { teams: [], winner: input.winner, expected: [] }, updates };
  const sizes = teams.map((team) => team.players.length);
  const count = sizes.reduce((sum, size) => sum + size, 0);
  const enemiesFaced = sizes.map((size) => count - size);
  const averageKnown = knownAverage(teams, ratings, formula === CONSERVED_FORMULA ? UNRANKED_SEED : ELO_MIN);
  const damagePerEnemy = teams.map((team, index) => team.players.map((player) => player.damage / Math.max(1, enemiesFaced[index])));
  if (formula === CONSERVED_FORMULA)
    return rateConserved(input, ratings, kFactor, averageKnown, damagePerEnemy, count / teams.length);
  const trackedDamage = teams.flatMap((team, index) => team.players.map((player, slot) => player.tracked ? damagePerEnemy[index][slot] : null).filter((value) => value !== null));
  const trackedAverage = trackedDamage.length > 0 ? trackedDamage.reduce((sum, value) => sum + value, 0) / trackedDamage.length : 1;
  const weights = teams.map((team) => team.players.map((player) => player.tracked ? 1 : RANDOM_WEIGHT));
  const elos = teams.map((team, index) => team.players.map((player, slot) => {
    if (!player.tracked) {
      return estimateRandomElo(averageKnown, damagePerEnemy[index][slot], trackedAverage);
    }
    const rating = ratings.get(player.id);
    return rating === undefined ? clampElo(averageKnown) : clampElo(rating);
  }));
  const strength = teams.map((team, index) => team.players.reduce((sum, _player, slot) => sum + weights[index][slot] * elos[index][slot], 0));
  const largest = Math.max(...sizes);
  const referenceCount = count / teams.length;
  const expected = expectationsFromStrengths(formula === SHORT_HANDED_FORMULA ? strength.map((value, index) => value - (largest - sizes[index]) * SHORT_HANDED_CREDIT) : formula === STRENGTH_FORMULA ? strength.map((value, index) => teamStrength(value, sizes[index], referenceCount)) : strength);
  const placed = formula === PLACEMENT_FORMULA && isPlacement(input.places, teams.length) ? placementScores(input.places) : null;
  const pool = teams.reduce((sum, team, index) => sum + team.players.reduce((teamSum, _player, slot) => teamSum + weights[index][slot] * damagePerEnemy[index][slot], 0), 0);
  const weightTotal = weights.flat().reduce((sum, weight) => sum + weight, 0);
  const ratingTotal = teams.reduce((sum, team, index) => sum + team.players.reduce((teamSum, _player, slot) => teamSum + weights[index][slot] * elos[index][slot], 0), 0);
  const lobbyMedian = median(damagePerEnemy.flat());
  const result = { teams: [], winner: input.winner, expected };
  teams.forEach((team, index) => {
    result.teams.push({
      players: team.players.map((player, slot) => {
        const weight = weights[index][slot];
        const before = elos[index][slot];
        const rate = damagePerEnemy[index][slot];
        const actualShare = pool > 0 ? weight * rate / pool : 0;
        const equalShare = weightTotal > 0 ? weight / weightTotal : 0;
        const ratingShare = ratingTotal > 0 ? weight * before / ratingTotal : 0;
        const expectedShare = 0.5 * equalShare + 0.5 * ratingShare;
        const predicted = expectedShare > 0 && actualShare > 0 ? Math.tanh(Math.log(actualShare / expectedShare) / PERFORMANCE_TAU) : -1;
        const againstLobby = lobbyMedian > 0 ? rate > 0 ? Math.tanh(Math.log(rate / lobbyMedian) / PERFORMANCE_TAU) : -1 : 0;
        const performance = againstLobby > 0 ? Math.max(predicted, againstLobby) : predicted;
        const outcome = placed ? placed[index] : index === input.winner ? 1 : 0;
        const playerK = usesProvisionalK(formula) && player.tracked ? provisionalK(kFactor, priorMatches?.get(player.id) ?? 0) : kFactor;
        const resultTerm = outcome - expected[index];
        const performanceTerm = PERFORMANCE_WEIGHT * performance;
        const delta = Math.round(playerK * (resultTerm + performanceTerm));
        const after = player.tracked ? clampElo(before + delta) : before;
        if (player.tracked)
          updates.set(player.id, after);
        return {
          id: player.tracked ? player.id : null,
          name: player.name,
          damage: player.damage,
          tracked: player.tracked,
          elo: before,
          eloBefore: before,
          eloAfter: after,
          delta: player.tracked ? after - before : 0,
          ...player.tracked ? {
            breakdown: {
              winShare: expected[index],
              result: resultTerm,
              performance: performanceTerm,
              k: playerK
            }
          } : {}
        };
      })
    });
  });
  return { result, updates };
}
function replay(events, roster, kFactor, legacyK = kFactor) {
  const elos = new Map;
  for (const player of roster)
    elos.set(player.id, player.baseElo === 0 ? 0 : clampElo(player.baseElo));
  const outcomes = new Map;
  const matchesPlayed = new Map;
  const ordered = [...events].sort((a, b) => a.position - b.position || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const event of ordered) {
    if (event.kind === "adjust") {
      const before = clampElo(elos.get(event.payload.playerId) ?? event.payload.elo);
      const after = clampElo(event.payload.elo);
      elos.set(event.payload.playerId, after);
      outcomes.set(event.id, {
        eventId: event.id,
        kind: "adjust",
        result: { playerId: event.payload.playerId, eloBefore: before, eloAfter: after }
      });
      continue;
    }
    const formula = eventFormula(event.payload);
    const eventK = formula !== 1 && isKFactor(event.payload.k) ? event.payload.k : legacyK;
    const { result, updates } = rateMatch(event.payload, elos, eventK, {
      formula,
      priorMatches: matchesPlayed
    });
    for (const [id, elo] of updates)
      elos.set(id, elo);
    if (result.teams.length > 0) {
      const seen = new Set;
      for (const team of event.payload.teams)
        for (const player of team.players)
          if (player.tracked)
            seen.add(player.id);
      for (const id of seen)
        matchesPlayed.set(id, (matchesPlayed.get(id) ?? 0) + 1);
    }
    outcomes.set(event.id, { eventId: event.id, kind: "match", result });
  }
  return { elos, outcomes };
}

// src/shared/profile.ts
var RECENT_LIMIT = 25;
var FORM_LIMIT = 10;
var DUO_MIN_MATCHES = 3;
var MOST_TEAMMATES = 3;
var MOST_RIVALS = 3;
var PROFILE_BASELINE_VERSION = 1;
function emptyBaseline() {
  return {
    version: PROFILE_BASELINE_VERSION,
    matches: 0,
    wins: 0,
    teamShare: 0,
    teamShareMatches: 0,
    peak: null,
    low: null,
    lastElo: null,
    lastAt: null,
    streak: 0,
    longestWin: 0,
    longestLoss: 0,
    bestWin: null,
    worstLoss: null,
    form: [],
    teammates: {},
    rivals: {},
    foldedEvents: 0
  };
}
var finite = (value, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
var count = (value) => Math.max(0, finite(value));
var readMark = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return null;
  const record = value;
  if (typeof record.eventId !== "string" || typeof record.label !== "string" || typeof record.delta !== "number")
    return null;
  return {
    eventId: record.eventId,
    at: count(record.at),
    label: record.label,
    delta: finite(record.delta)
  };
};
var readTallies = (value, read) => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return {};
  const out = {};
  for (const [id, entry] of Object.entries(value)) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry))
      continue;
    const tally = read(entry);
    if (tally)
      out[id] = tally;
  }
  return out;
};
var readTeammate = (record) => {
  if (typeof record.name !== "string")
    return null;
  return {
    name: record.name,
    matches: count(record.matches),
    wins: count(record.wins),
    lastAt: count(record.lastAt)
  };
};
var readRival = (record) => {
  if (typeof record.name !== "string")
    return null;
  return {
    name: record.name,
    matches: count(record.matches),
    winsFor: count(record.winsFor),
    winsAgainst: count(record.winsAgainst),
    duels: count(record.duels),
    duelWins: count(record.duelWins),
    damageFor: count(record.damageFor),
    damageAgainst: count(record.damageAgainst),
    lastAt: count(record.lastAt)
  };
};
function normalizeBaseline(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return null;
  const record = value;
  if (record.version !== PROFILE_BASELINE_VERSION)
    return null;
  const optionalElo = (elo) => typeof elo === "number" && Number.isFinite(elo) ? elo : null;
  return {
    version: PROFILE_BASELINE_VERSION,
    matches: count(record.matches),
    wins: count(record.wins),
    teamShare: count(record.teamShare),
    teamShareMatches: count(record.teamShareMatches),
    peak: optionalElo(record.peak),
    low: optionalElo(record.low),
    lastElo: optionalElo(record.lastElo),
    lastAt: optionalElo(record.lastAt),
    streak: finite(record.streak),
    longestWin: count(record.longestWin),
    longestLoss: count(record.longestLoss),
    bestWin: readMark(record.bestWin),
    worstLoss: readMark(record.worstLoss),
    form: Array.isArray(record.form) ? record.form.filter((entry) => entry === "W" || entry === "L").slice(-FORM_LIMIT) : [],
    teammates: readTallies(record.teammates, readTeammate),
    rivals: readTallies(record.rivals, readRival),
    foldedEvents: count(record.foldedEvents)
  };
}
var copyBaseline = (baseline) => ({
  ...baseline,
  form: [...baseline.form],
  teammates: Object.fromEntries(Object.entries(baseline.teammates).map(([id, tally]) => [id, { ...tally }])),
  rivals: Object.fromEntries(Object.entries(baseline.rivals).map(([id, tally]) => [id, { ...tally }]))
});
var findPlayer = (event, playerId) => {
  for (let teamIndex = 0;teamIndex < event.teams.length; teamIndex += 1) {
    const team = event.teams[teamIndex];
    if (!team)
      continue;
    for (const player of team.players)
      if (player.tracked && player.id === playerId)
        return { teamIndex, player };
  }
  return null;
};
function accumulate(playerId, events, seed) {
  const baseline = seed ? copyBaseline(seed) : emptyBaseline();
  const series = [];
  const recent = [];
  let started = baseline.lastElo !== null;
  if (started)
    series.push({ at: baseline.lastAt ?? 0, elo: baseline.lastElo });
  const recordElo = (at, before, after) => {
    if (!started) {
      series.push({ at, elo: before });
      started = true;
    }
    baseline.peak = baseline.peak === null ? before : Math.max(baseline.peak, before, after);
    baseline.low = baseline.low === null ? before : Math.min(baseline.low, before, after);
    baseline.lastElo = after;
    baseline.lastAt = at;
    series.push({ at, elo: after });
  };
  const ordered = [...events].sort((a, b) => a.position - b.position || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  for (const event of ordered) {
    if (event.kind === "adjust") {
      if (event.playerId !== playerId)
        continue;
      recordElo(event.createdAt, event.eloBefore, event.eloAfter);
      recent.push({
        id: event.id,
        at: event.createdAt,
        kind: "adjust",
        label: event.reason || "Manual rating",
        delta: event.delta,
        eloBefore: event.eloBefore,
        eloAfter: event.eloAfter
      });
      continue;
    }
    const found = findPlayer(event, playerId);
    if (!found)
      continue;
    const { teamIndex, player } = found;
    const won = teamIndex === event.winner;
    const team = event.teams[teamIndex];
    const teamDamage = team ? team.players.reduce((sum, entry) => sum + entry.damage, 0) : 0;
    baseline.matches += 1;
    if (won)
      baseline.wins += 1;
    if (team && team.players.length > 1 && teamDamage > 0) {
      baseline.teamShare += player.damage / teamDamage;
      baseline.teamShareMatches += 1;
    }
    baseline.streak = won ? Math.max(1, baseline.streak + 1) : Math.min(-1, baseline.streak - 1);
    if (baseline.streak > 0)
      baseline.longestWin = Math.max(baseline.longestWin, baseline.streak);
    else
      baseline.longestLoss = Math.max(baseline.longestLoss, -baseline.streak);
    baseline.form.push(won ? "W" : "L");
    if (baseline.form.length > FORM_LIMIT)
      baseline.form.splice(0, baseline.form.length - FORM_LIMIT);
    const mark = {
      eventId: event.id,
      at: event.createdAt,
      label: event.label || "Match",
      delta: player.delta
    };
    if (won && (!baseline.bestWin || mark.delta > baseline.bestWin.delta))
      baseline.bestWin = mark;
    if (!won && (!baseline.worstLoss || mark.delta < baseline.worstLoss.delta))
      baseline.worstLoss = mark;
    event.teams.forEach((team, index) => {
      for (const other of team.players) {
        if (!other.tracked || !other.id || other.id === playerId)
          continue;
        if (index === teamIndex) {
          const tally = baseline.teammates[other.id] ??= {
            name: other.name,
            matches: 0,
            wins: 0,
            lastAt: 0
          };
          tally.name = other.name;
          tally.matches += 1;
          if (won)
            tally.wins += 1;
          tally.lastAt = Math.max(tally.lastAt, event.createdAt);
          continue;
        }
        const tally = baseline.rivals[other.id] ??= {
          name: other.name,
          matches: 0,
          winsFor: 0,
          winsAgainst: 0,
          duels: 0,
          duelWins: 0,
          damageFor: 0,
          damageAgainst: 0,
          lastAt: 0
        };
        tally.name = other.name;
        tally.matches += 1;
        if (won)
          tally.winsFor += 1;
        else
          tally.winsAgainst += 1;
        if (event.teams.length === 2) {
          tally.duels += 1;
          if (won)
            tally.duelWins += 1;
        }
        tally.damageFor += player.damage;
        tally.damageAgainst += other.damage;
        tally.lastAt = Math.max(tally.lastAt, event.createdAt);
      }
    });
    recordElo(event.createdAt, player.eloBefore, player.eloAfter);
    recent.push({
      id: event.id,
      at: event.createdAt,
      kind: "match",
      label: event.label || "Match",
      won,
      damage: player.damage,
      delta: player.delta,
      eloBefore: player.eloBefore,
      eloAfter: player.eloAfter
    });
  }
  return { baseline, series, recent };
}
function foldProfile(events, playerId, existing) {
  const baseline = accumulate(playerId, events, existing).baseline;
  baseline.foldedEvents += events.length;
  return baseline;
}
var percent = (wins, matches) => matches > 0 ? wins / matches : 0;
var rank = (a, b, ...keys) => {
  for (const key of keys) {
    const gap = key(b) - key(a);
    if (gap !== 0)
      return gap;
  }
  return a.name.localeCompare(b.name);
};
function deriveProfile(input) {
  const { baseline, series, recent } = accumulate(input.playerId, input.events, normalizeBaseline(input.baseline ?? null));
  const { matches, wins } = baseline;
  const currentElo = input.currentElo;
  const peakElo = baseline.peak === null ? currentElo : Math.max(baseline.peak, currentElo);
  const lowElo = baseline.low === null ? currentElo : Math.min(baseline.low, currentElo);
  const last = series[series.length - 1];
  if (!last)
    series.push({ at: baseline.lastAt ?? 0, elo: currentElo });
  else if (last.elo !== currentElo)
    series.push({ at: Math.max(last.at, baseline.lastAt ?? 0), elo: currentElo });
  const roster = input.rosterIds ? new Set(input.rosterIds) : null;
  const isActive = (id) => roster ? roster.has(id) : true;
  const teammates = Object.entries(baseline.teammates).map(([playerId, tally]) => ({
    playerId,
    name: tally.name,
    username: input.usernames?.[playerId] ?? "",
    matches: tally.matches,
    wins: tally.wins,
    winRate: percent(tally.wins, tally.matches),
    lastAt: tally.lastAt,
    active: isActive(playerId)
  })).sort((a, b) => rank(a, b, (entry) => entry.matches, (entry) => entry.wins));
  const teammatePool = teammates.filter((entry) => entry.active);
  const leastCommon = teammatePool.length > 1 ? teammatePool[teammatePool.length - 1] : null;
  const bestDuo = teammatePool.filter((entry) => entry.matches >= DUO_MIN_MATCHES).sort((a, b) => rank(a, b, (entry) => entry.winRate, (entry) => entry.matches))[0] ?? null;
  const rivals = Object.entries(baseline.rivals).map(([playerId, tally]) => ({
    playerId,
    name: tally.name,
    username: input.usernames?.[playerId] ?? "",
    matches: tally.matches,
    winsFor: tally.winsFor,
    winsAgainst: tally.winsAgainst,
    duels: tally.duels,
    duelWins: tally.duelWins,
    damageFor: tally.damageFor,
    damageAgainst: tally.damageAgainst,
    lastAt: tally.lastAt,
    active: isActive(playerId)
  })).sort((a, b) => rank(a, b, (entry) => entry.matches, (entry) => entry.winsAgainst));
  const rivalPool = rivals.filter((entry) => entry.active);
  const toughest = rivalPool.sort((a, b) => rank(a, b, (entry) => entry.winsAgainst, (entry) => entry.matches))[0] ?? null;
  const favourite = rivalPool.sort((a, b) => rank(a, b, (entry) => entry.winsFor, (entry) => entry.matches))[0] ?? null;
  return {
    stats: {
      matches,
      wins,
      losses: Math.max(0, matches - wins),
      winRate: percent(wins, matches),
      streak: baseline.streak,
      longestWin: baseline.longestWin,
      longestLoss: baseline.longestLoss,
      form: baseline.form.slice(-FORM_LIMIT),
      currentElo,
      peakElo,
      lowElo,
      avgTeamShare: baseline.teamShareMatches > 0 ? baseline.teamShare / baseline.teamShareMatches : 0,
      teamShareMatches: baseline.teamShareMatches,
      bestWin: baseline.bestWin,
      worstLoss: baseline.worstLoss
    },
    eloSeries: series,
    recent: recent.slice(-RECENT_LIMIT).reverse(),
    teammates: {
      mostCommon: teammates.slice(0, MOST_TEAMMATES),
      leastCommon,
      bestDuo
    },
    rivals: {
      top: rivals.slice(0, MOST_RIVALS),
      toughest,
      favourite
    },
    coverage: {
      logMatches: input.events.filter((event) => event.kind === "match").length,
      foldedEvents: baseline.foldedEvents,
      squashedRemoved: input.squashed?.removed ?? 0
    }
  };
}
function viewsFromOutcomes(events, outcomes) {
  return events.map((event) => {
    const outcome = outcomes.get(event.id);
    if (event.kind === "adjust") {
      const result = outcome?.kind === "adjust" ? outcome.result : null;
      return {
        id: event.id,
        kind: "adjust",
        position: event.position,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        playerId: event.payload.playerId,
        name: "",
        reason: event.payload.reason,
        eloBefore: result?.eloBefore ?? event.payload.elo,
        eloAfter: result?.eloAfter ?? event.payload.elo,
        delta: result === null ? 0 : result.eloAfter - result.eloBefore
      };
    }
    const match = outcome?.kind === "match" ? outcome.result : null;
    return {
      id: event.id,
      kind: "match",
      position: event.position,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      label: event.payload.label,
      winner: event.payload.winner,
      teams: event.payload.teams.map((team, teamIndex) => ({
        players: team.players.map((player, slot) => {
          const result = match?.teams[teamIndex]?.players[slot];
          return {
            id: player.tracked ? player.id : null,
            name: result?.name ?? player.name,
            damage: player.damage,
            tracked: player.tracked,
            elo: result?.elo ?? 0,
            eloBefore: result?.eloBefore ?? 0,
            eloAfter: result?.eloAfter ?? 0,
            delta: result?.delta ?? 0,
            breakdown: result?.breakdown
          };
        })
      }))
    };
  });
}

// src/shared/bench.ts
function matchSitOutCounts(events, players) {
  const counts = {};
  for (const event of events) {
    if (event.kind !== "match")
      continue;
    const played = new Set;
    const teams = "payload" in event ? event.payload.teams : event.teams;
    for (const team of teams)
      for (const player of team.players)
        if (player.tracked && player.id)
          played.add(player.id);
    for (const player of players) {
      if (player.createdAt > event.createdAt)
        continue;
      if (!played.has(player.id))
        counts[player.id] = (counts[player.id] ?? 0) + 1;
    }
  }
  return counts;
}

// src/shared/history.ts
function playerHistory(events, playerId) {
  const entries = [];
  for (const event of events) {
    if (event.kind === "adjust") {
      if (event.playerId !== playerId)
        continue;
      entries.push({
        id: event.id,
        position: event.position,
        createdAt: event.createdAt,
        kind: "adjust",
        label: event.reason || "Manual rating",
        delta: event.delta,
        eloBefore: event.eloBefore,
        eloAfter: event.eloAfter
      });
      continue;
    }
    event.teams.forEach((team, teamIndex) => {
      for (const player of team.players) {
        if (!player.tracked || player.id !== playerId)
          continue;
        entries.push({
          id: event.id,
          position: event.position,
          createdAt: event.createdAt,
          kind: "match",
          label: event.label || "Match",
          delta: player.delta,
          eloBefore: player.eloBefore,
          eloAfter: player.eloAfter,
          won: teamIndex === event.winner
        });
      }
    });
  }
  return entries.sort((a, b) => a.position - b.position || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

// src/shared/roles.ts
var ROLES = [
  {
    id: "sniper",
    label: "Sniper",
    short: "SN",
    hint: "Long-range picks and sightline control"
  },
  {
    id: "push",
    label: "Push",
    short: "PU",
    hint: "Takes space and forces the pace"
  },
  {
    id: "antipush",
    label: "Anti-push",
    short: "AP",
    hint: "Holds a lane and stops the other side pushing"
  },
  {
    id: "entry",
    label: "Entry",
    short: "EN",
    hint: "First through the door, opens the site"
  },
  {
    id: "support",
    label: "Support",
    short: "SU",
    hint: "Utility, smokes, heals and trades for the team"
  },
  {
    id: "flank",
    label: "Flank",
    short: "FL",
    hint: "Off-angles, lurks and back-line pressure"
  },
  {
    id: "igl",
    label: "IGL",
    short: "IG",
    hint: "Calls the round"
  },
  {
    id: "flex",
    label: "Flex",
    short: "FX",
    hint: "Fills whatever the team is missing"
  }
];
var ROLE_IDS = ROLES.map((role) => role.id);
var byId = new Map(ROLES.map((role) => [role.id, role]));
function normalizeTags(value, allowed = ROLE_IDS) {
  if (!Array.isArray(value))
    return [];
  const chosen = new Set;
  for (const item of value)
    if (typeof item === "string")
      chosen.add(item);
  return allowed.filter((id) => chosen.has(id));
}
var ROLE_COUNT = ROLE_IDS.length;

// src/worker/auth.ts
import { createFreebuffAuth } from "@freebuff/auth";

// src/worker/session.ts
var encoder = new TextEncoder;
var decoder = new TextDecoder;
var SESSION_COOKIE = "teammaker_session";
var OAUTH_COOKIE = "teammaker_oauth";
var SESSION_MAX_AGE = 30 * 24 * 60 * 60;
var SESSION_REFRESH_AFTER = 24 * 60 * 60 * 1000;
var base64url = (bytes) => {
  let binary = "";
  for (const byte of bytes)
    binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
var fromBase64url = (value) => {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - padded.length % 4) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0;index < binary.length; index += 1)
    bytes[index] = binary.charCodeAt(index);
  return bytes;
};
function randomToken(bytes) {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return base64url(buffer);
}
async function sha256Base64Url(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return base64url(new Uint8Array(digest));
}
var timingSafeEqual = (a, b) => {
  if (a.length !== b.length)
    return false;
  let difference = 0;
  for (let index = 0;index < a.length; index += 1)
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
};
var hmacKey = (secret) => crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
var signature = async (secret, payload) => base64url(new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(payload))));
async function seal(secret, value) {
  const payload = base64url(encoder.encode(JSON.stringify(value)));
  return `${payload}.${await signature(secret, payload)}`;
}
async function open(secret, sealed) {
  const [payload, mac, ...rest] = sealed.split(".");
  if (!payload || !mac || rest.length > 0)
    return null;
  if (!timingSafeEqual(await signature(secret, payload), mac))
    return null;
  try {
    return JSON.parse(decoder.decode(fromBase64url(payload)));
  } catch {
    return null;
  }
}
function readCookie(request, name) {
  const header = request.headers.get("cookie");
  if (!header)
    return null;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1)
      continue;
    if (part.slice(0, index).trim() === name)
      return part.slice(index + 1).trim();
  }
  return null;
}
function cookie(name, value, options) {
  const parts = [
    `${name}=${value}`,
    `Path=${options.path ?? "/"}`,
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.floor(options.maxAge)}`
  ];
  if (options.secure)
    parts.push("Secure");
  return parts.join("; ");
}
function clearCookie(name, secure, path = "/") {
  return cookie(name, "", { maxAge: 0, secure, path });
}
async function issueSession(secret, user, secure, now = Date.now()) {
  const issued = Math.floor(now / 1000);
  const claims = {
    sub: user.sub,
    name: user.name,
    email: user.email,
    iat: issued,
    exp: issued + SESSION_MAX_AGE
  };
  return cookie(SESSION_COOKIE, await seal(secret, claims), {
    maxAge: SESSION_MAX_AGE,
    secure
  });
}
async function readSession(request, env, now = Date.now()) {
  const secret = env.SESSION_SECRET;
  if (!secret)
    return null;
  const sealed = readCookie(request, SESSION_COOKIE);
  if (!sealed)
    return null;
  const claims = await open(secret, sealed);
  if (!claims || typeof claims.sub !== "string" || !claims.sub)
    return null;
  if (!Number.isFinite(claims.exp) || claims.exp * 1000 <= now)
    return null;
  return {
    user: { sub: claims.sub, name: claims.name, email: claims.email },
    stale: now - claims.iat * 1000 > SESSION_REFRESH_AFTER
  };
}
async function refreshSession(request, env, secure) {
  const session = await readSession(request, env);
  if (!session?.stale || !env.SESSION_SECRET)
    return null;
  return issueSession(env.SESSION_SECRET, session.user, secure);
}
var ACCOUNTS_COOKIE = "teammaker_accounts";
var MAX_ACCOUNTS = 5;
var tidyAccount = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return null;
  const account = value;
  if (typeof account.sub !== "string" || !account.sub)
    return null;
  const entry = { sub: account.sub };
  if (typeof account.name === "string" && account.name)
    entry.name = account.name;
  if (typeof account.email === "string" && account.email)
    entry.email = account.email;
  return entry;
};
async function readAccounts(request, env) {
  const secret = env.SESSION_SECRET;
  if (!secret)
    return [];
  const sealed = readCookie(request, ACCOUNTS_COOKIE);
  if (!sealed)
    return [];
  const claims = await open(secret, sealed);
  if (!claims || claims.v !== 1 || !Array.isArray(claims.accounts))
    return [];
  const seen = new Set;
  const accounts = [];
  for (const value of claims.accounts) {
    const account = tidyAccount(value);
    if (!account || seen.has(account.sub))
      continue;
    seen.add(account.sub);
    accounts.push(account);
    if (accounts.length === MAX_ACCOUNTS)
      break;
  }
  return accounts;
}
async function accountsCookie(accounts, secret, secure) {
  return cookie(ACCOUNTS_COOKIE, await seal(secret, { v: 1, accounts }), {
    maxAge: SESSION_MAX_AGE,
    secure
  });
}
function rememberAccount(accounts, user) {
  const entry = { sub: user.sub };
  if (user.name)
    entry.name = user.name;
  if (user.email)
    entry.email = user.email;
  return [entry, ...accounts.filter((account) => account.sub !== user.sub)].slice(0, MAX_ACCOUNTS);
}
function forgetAccount(accounts, sub) {
  return accounts.filter((account) => account.sub !== sub);
}
var sameAccounts = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// src/worker/auth.ts
var LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);
function isLocalPreview(request, env) {
  return !env.FREEBUFF_CLIENT_ID && !env.APP_ORIGIN && LOOPBACK.has(new URL(request.url).hostname);
}
function googleCredentials(env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET || !env.APP_ORIGIN)
    return null;
  try {
    return {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      secret: env.SESSION_SECRET,
      origin: new URL(env.APP_ORIGIN).origin
    };
  } catch {
    return null;
  }
}
function authMode(request, env) {
  if (isLocalPreview(request, env))
    return "local";
  if (googleCredentials(env))
    return "google";
  return env.FREEBUFF_CLIENT_ID && env.APP_ORIGIN ? "freebuff" : "setup";
}
var cached;
function getAuth(env) {
  if (!env.FREEBUFF_CLIENT_ID || !env.APP_ORIGIN)
    return null;
  const origin = new URL(env.APP_ORIGIN);
  const key = JSON.stringify([
    env.FREEBUFF_CLIENT_ID,
    env.FREEBUFF_ISSUER,
    env.APP_ORIGIN
  ]);
  if (cached?.key !== key) {
    cached = {
      key,
      auth: createFreebuffAuth({
        clientId: env.FREEBUFF_CLIENT_ID,
        issuer: env.FREEBUFF_ISSUER || undefined,
        baseUrl: env.APP_ORIGIN,
        allowInsecureLocalhost: origin.protocol === "http:" && LOOPBACK.has(origin.hostname)
      })
    };
  }
  return cached.auth;
}
async function currentUser(request, env) {
  const session = await readSession(request, env);
  if (session)
    return session.user;
  const auth = getAuth(env);
  if (auth)
    return auth.getUser(request);
  return isLocalPreview(request, env) ? { sub: "local-preview", name: "Local preview" } : null;
}
function appOrigin(request, env) {
  return env.APP_ORIGIN || (isLocalPreview(request, env) ? new URL(request.url).origin : null);
}

// src/worker/google.ts
import { isSameOriginRequest } from "@freebuff/auth";
import { createRemoteJWKSet, jwtVerify } from "jose";

// src/worker/db.ts
var schema = [
  `CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    owner_sub TEXT NOT NULL,
    owner_name TEXT NOT NULL DEFAULT '',
    owner_email TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    k_factor INTEGER NOT NULL DEFAULT 32,
    visibility TEXT NOT NULL DEFAULT 'private',
    allow_create_requests INTEGER NOT NULL DEFAULT 1,
    allow_represent_requests INTEGER NOT NULL DEFAULT 1,
    rev INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS groups_owner ON groups(owner_sub, deleted_at)`,
  `CREATE TABLE IF NOT EXISTS group_write_receipts (
    group_id TEXT NOT NULL,
    actor TEXT NOT NULL,
    request_id TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    revision INTEGER NOT NULL,
    status INTEGER NOT NULL,
    response TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (group_id, actor, request_id)
  )`,
  `CREATE INDEX IF NOT EXISTS group_write_order ON group_write_receipts(group_id, revision)`,
  `CREATE TABLE IF NOT EXISTS group_members (
    group_id TEXT NOT NULL,
    user_sub TEXT NOT NULL,
    role TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    invite_id TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (group_id, user_sub)
  )`,
  `CREATE INDEX IF NOT EXISTS group_members_user ON group_members(user_sub)`,
  `CREATE TABLE IF NOT EXISTS group_invites (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    role TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    token TEXT NOT NULL DEFAULT '',
    created_by_sub TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    revoked_at INTEGER,
    expires_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS group_invites_group ON group_invites(group_id, revoked_at)`,
  `CREATE TABLE IF NOT EXISTS group_tags (
    group_id TEXT NOT NULL,
    id TEXT NOT NULL,
    label TEXT NOT NULL,
    short TEXT NOT NULL DEFAULT '',
    sort INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (group_id, id)
  )`,
  `CREATE INDEX IF NOT EXISTS group_tags_order ON group_tags(group_id, sort, id)`,
  `CREATE TABLE IF NOT EXISTS group_player_emails (
    group_id TEXT NOT NULL,
    player_id TEXT NOT NULL,
    email TEXT NOT NULL,
    added_by_sub TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (group_id, player_id, email)
  )`,
  `CREATE INDEX IF NOT EXISTS player_emails_player ON group_player_emails(group_id, player_id)`,
  `CREATE INDEX IF NOT EXISTS player_emails_email ON group_player_emails(group_id, email)`,
  `CREATE TABLE IF NOT EXISTS group_player_requests (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    requester_sub TEXT NOT NULL,
    requester_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    kind TEXT NOT NULL,
    player_id TEXT,
    name TEXT,
    username TEXT,
    note TEXT NOT NULL DEFAULT '',
    invite_id TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    decided_by_sub TEXT,
    decided_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS player_requests_group ON group_player_requests(group_id, status, created_at)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS player_requests_pending ON group_player_requests(group_id, requester_sub) WHERE status = 'pending'`,
  `CREATE TABLE IF NOT EXISTS group_bookmarks (
    user_sub TEXT NOT NULL,
    group_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    lost_at INTEGER,
    noticed_at INTEGER,
    PRIMARY KEY (user_sub, group_id)
  )`,
  `CREATE INDEX IF NOT EXISTS group_bookmarks_user ON group_bookmarks(user_sub)`,
  `CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY,
    owner_sub TEXT NOT NULL,
    group_id TEXT,
    name TEXT NOT NULL,
    username TEXT NOT NULL DEFAULT '',
    skill INTEGER NOT NULL,
    elo INTEGER NOT NULL DEFAULT 0,
    base_elo INTEGER NOT NULL DEFAULT 0,
    tags TEXT NOT NULL DEFAULT '[]',
    sitting_out INTEGER NOT NULL DEFAULT 0,
    deleted_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS players_owner ON players(owner_sub, created_at ASC, id ASC)`,
  `CREATE TABLE IF NOT EXISTS rounds (
    id TEXT PRIMARY KEY,
    owner_sub TEXT NOT NULL,
    group_id TEXT,
    config TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS rounds_owner ON rounds(owner_sub, created_at DESC, id DESC)`,
  `CREATE TABLE IF NOT EXISTS rating_events (
    id TEXT PRIMARY KEY,
    owner_sub TEXT NOT NULL,
    group_id TEXT,
    position INTEGER NOT NULL,
    kind TEXT NOT NULL,
    payload TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS rating_events_owner ON rating_events(owner_sub, position ASC, created_at ASC)`,
  `CREATE TABLE IF NOT EXISTS rating_results (
    event_id TEXT NOT NULL,
    owner_sub TEXT NOT NULL,
    group_id TEXT,
    slot TEXT NOT NULL,
    player_id TEXT,
    name TEXT NOT NULL,
    elo_before INTEGER NOT NULL,
    elo_after INTEGER NOT NULL,
    delta INTEGER NOT NULL,
    PRIMARY KEY (event_id, slot)
  )`,
  `CREATE INDEX IF NOT EXISTS rating_results_player ON rating_results(owner_sub, player_id)`,
  `CREATE TABLE IF NOT EXISTS settings (
    owner_sub TEXT PRIMARY KEY,
    k_factor INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rating_meta (
    owner_sub TEXT PRIMARY KEY,
    legacy_k INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS group_rating_meta (
    group_id TEXT PRIMARY KEY,
    legacy_k INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS log_squashes (
    owner_sub TEXT PRIMARY KEY,
    removed INTEGER NOT NULL,
    squashed_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS group_squashes (
    group_id TEXT PRIMARY KEY,
    removed INTEGER NOT NULL,
    squashed_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS group_player_profiles (
    group_id TEXT NOT NULL,
    player_id TEXT NOT NULL,
    stats TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (group_id, player_id)
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    user_sub TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    email_verified INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    last_login_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS user_identities (
    provider TEXT NOT NULL,
    provider_sub TEXT NOT NULL,
    user_sub TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    email_verified INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    PRIMARY KEY (provider, provider_sub)
  )`,
  `CREATE INDEX IF NOT EXISTS user_identities_user ON user_identities(user_sub)`,
  `CREATE INDEX IF NOT EXISTS user_identities_email ON user_identities(email)`
];
var REQUIRED_TABLES = [
  "group_write_receipts",
  "players",
  "rounds",
  "rating_events",
  "rating_results",
  "settings",
  "rating_meta",
  "log_squashes",
  "groups",
  "group_members",
  "group_invites",
  "group_tags",
  "group_player_emails",
  "group_player_requests",
  "group_bookmarks",
  "group_rating_meta",
  "group_squashes",
  "group_player_profiles",
  "users",
  "user_identities"
];
var TAG_COLUMN = `ALTER TABLE players ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'`;
var USERNAME_COLUMN = `ALTER TABLE players ADD COLUMN username TEXT NOT NULL DEFAULT ''`;
var ELO_COLUMN = `ALTER TABLE players ADD COLUMN elo INTEGER NOT NULL DEFAULT 0`;
var BASE_ELO_COLUMN = `ALTER TABLE players ADD COLUMN base_elo INTEGER NOT NULL DEFAULT 0`;
var DELETED_AT_COLUMN = `ALTER TABLE players ADD COLUMN deleted_at INTEGER`;
var OWNER_EMAIL_COLUMN = `ALTER TABLE groups ADD COLUMN owner_email TEXT NOT NULL DEFAULT ''`;
var MEMBER_EMAIL_COLUMN = `ALTER TABLE group_members ADD COLUMN email TEXT NOT NULL DEFAULT ''`;
var INVITE_TOKEN_COLUMN = `ALTER TABLE group_invites ADD COLUMN token TEXT NOT NULL DEFAULT ''`;
var MEMBER_INVITE_COLUMN = `ALTER TABLE group_members ADD COLUMN invite_id TEXT`;
var REQUEST_INVITE_COLUMN = `ALTER TABLE group_player_requests ADD COLUMN invite_id TEXT`;
var VISIBILITY_COLUMN = `ALTER TABLE groups ADD COLUMN visibility TEXT NOT NULL DEFAULT 'private'`;
var ALLOW_CREATE_COLUMN = `ALTER TABLE groups ADD COLUMN allow_create_requests INTEGER NOT NULL DEFAULT 1`;
var ALLOW_REPRESENT_COLUMN = `ALTER TABLE groups ADD COLUMN allow_represent_requests INTEGER NOT NULL DEFAULT 1`;
var GROUP_COLUMNS = [
  ["players", "group_id TEXT"],
  ["rating_events", "group_id TEXT"],
  ["rating_results", "group_id TEXT"],
  ["rounds", "group_id TEXT"],
  ["log_squashes", "group_id TEXT"]
];
var TABLES = `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (${REQUIRED_TABLES.map((table) => `'${table}'`).join(", ")})`;
var COLUMNS = "SELECT name FROM pragma_table_info('players')";
var hasColumn = async (db, table, column) => {
  const info = await db.prepare(`SELECT name FROM pragma_table_info('${table}')`).all();
  return info.results.some((entry) => entry.name === column);
};
var ensureColumns = async (db) => {
  const columns = await db.prepare(COLUMNS).all();
  const names = new Set(columns.results.map((column) => column.name));
  const missing = [];
  if (!names.has("tags"))
    missing.push(TAG_COLUMN);
  if (!names.has("username"))
    missing.push(USERNAME_COLUMN);
  if (!names.has("elo"))
    missing.push(ELO_COLUMN);
  if (!names.has("base_elo"))
    missing.push(BASE_ELO_COLUMN);
  if (!names.has("deleted_at"))
    missing.push(DELETED_AT_COLUMN);
  if (missing.length > 0)
    await db.batch(missing.map((sql) => db.prepare(sql)));
  if (!names.has("elo") || !names.has("base_elo")) {
    await db.prepare("UPDATE players SET elo = skill * 100, base_elo = skill * 100 WHERE elo = 0").run();
  }
  const emails = [];
  if (!await hasColumn(db, "groups", "owner_email"))
    emails.push(db.prepare(OWNER_EMAIL_COLUMN));
  if (!await hasColumn(db, "group_members", "email"))
    emails.push(db.prepare(MEMBER_EMAIL_COLUMN));
  if (emails.length > 0)
    await db.batch(emails);
  const listing = [];
  if (!await hasColumn(db, "groups", "visibility"))
    listing.push(db.prepare(VISIBILITY_COLUMN));
  if (!await hasColumn(db, "groups", "allow_create_requests"))
    listing.push(db.prepare(ALLOW_CREATE_COLUMN));
  if (!await hasColumn(db, "groups", "allow_represent_requests"))
    listing.push(db.prepare(ALLOW_REPRESENT_COLUMN));
  if (listing.length > 0)
    await db.batch(listing);
  const invites = [];
  if (!await hasColumn(db, "group_invites", "token"))
    invites.push(db.prepare(INVITE_TOKEN_COLUMN));
  if (!await hasColumn(db, "group_members", "invite_id"))
    invites.push(db.prepare(MEMBER_INVITE_COLUMN));
  if (!await hasColumn(db, "group_player_requests", "invite_id"))
    invites.push(db.prepare(REQUEST_INVITE_COLUMN));
  if (invites.length > 0)
    await db.batch(invites);
  await ensureGroupColumns(db);
};
var ensureGroupColumns = async (db) => {
  const statements = [];
  for (const [table, column] of GROUP_COLUMNS) {
    const info = await db.prepare(`SELECT name FROM pragma_table_info('${table}')`).all();
    if (!info.results.some((entry) => entry.name === "group_id"))
      statements.push(db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column}`));
  }
  if (statements.length > 0)
    await db.batch(statements);
};
var groupIndexes = [
  `CREATE INDEX IF NOT EXISTS players_group ON players(group_id, created_at ASC, id ASC)`,
  `CREATE INDEX IF NOT EXISTS rounds_group ON rounds(group_id, created_at DESC, id DESC)`,
  `CREATE INDEX IF NOT EXISTS rating_events_group ON rating_events(group_id, position ASC, created_at ASC)`,
  `CREATE INDEX IF NOT EXISTS rating_results_group ON rating_results(group_id, event_id)`,
  `CREATE INDEX IF NOT EXISTS groups_listed ON groups(visibility, updated_at DESC)`
];
var backfill = [
  `INSERT OR IGNORE INTO users (user_sub, name, email, email_verified, created_at, updated_at, last_login_at)
   SELECT s, n, e, 0, t, t, NULL FROM (
     SELECT owner_sub AS s, owner_name AS n, owner_email AS e, created_at AS t FROM groups
     UNION ALL
     SELECT user_sub, '', '', created_at FROM group_members
     UNION ALL
     SELECT owner_sub, '', '', created_at FROM players
   )`,
  `INSERT OR IGNORE INTO user_identities (provider, provider_sub, user_sub, email, email_verified, created_at, last_seen_at)
   SELECT 'freebuff', user_sub, user_sub, email, 0, created_at, updated_at
   FROM users WHERE user_sub NOT LIKE 'google:%'`
];
function backfillIdentities(db) {
  return db.batch(backfill.map((sql) => db.prepare(sql))).then(() => {
    return;
  });
}
var bootstrap = async (db) => {
  const tables = await db.prepare(TABLES).all();
  if (tables.results.length < REQUIRED_TABLES.length) {
    await db.batch(schema.map((sql) => db.prepare(sql)));
  }
  await ensureColumns(db);
  await db.batch(groupIndexes.map((sql) => db.prepare(sql)));
  await backfillIdentities(db);
};
var ready = new WeakMap;
function ensureSchema(db) {
  let pending = ready.get(db);
  if (!pending) {
    pending = bootstrap(db).catch(async (error) => {
      console.warn("Teammaker: schema bootstrap failed, retrying once", error instanceof Error ? error.message : error);
      await new Promise((resolve) => setTimeout(resolve, 100));
      try {
        await bootstrap(db);
      } catch (retryError) {
        ready.delete(db);
        throw retryError;
      }
    });
    ready.set(db, pending);
  }
  return pending;
}
var parseTags = (value, allowed) => {
  if (!value)
    return [];
  try {
    return normalizeTags(JSON.parse(value), allowed);
  } catch {
    return [];
  }
};
var mapPlayer = (row, allowedTags, emails) => ({
  id: row.id,
  name: row.name,
  username: row.username ?? "",
  skill: skillFromElo(row.elo),
  elo: row.elo,
  tags: parseTags(row.tags, allowedTags),
  emails: [...emails ?? []],
  createdAt: row.created_at,
  updatedAt: row.updated_at
});
var asString = (value, fallback = "") => typeof value === "string" ? value : fallback;
var mapRound = (row) => {
  try {
    const config = JSON.parse(row.config);
    if (!config || !Array.isArray(config.teams))
      return null;
    const legacy = config.version !== 2;
    const teams = config.teams.map((team) => {
      const entry = team ?? {};
      const players = Array.isArray(entry.players) ? entry.players : [];
      return {
        sum: (Number(entry.sum) || 0) * (legacy ? 100 : 1),
        players: players.map((player) => {
          const raw = player ?? {};
          return {
            id: asString(raw.id),
            name: asString(raw.name),
            elo: clampElo(legacy ? (Number(raw.skill) || 1) * 100 : Number(raw.elo)),
            tags: normalizeTags(raw.tags)
          };
        })
      };
    });
    const benchedIds = Array.isArray(config.benchedIds) ? config.benchedIds.filter((id) => typeof id === "string") : [];
    return {
      id: row.id,
      createdAt: row.created_at,
      config: {
        version: 2,
        teamCount: Number(config.teamCount) || 1,
        tolerance: (Number(config.tolerance) || 0) * (legacy ? 100 : 1),
        spread: (Number(config.spread) || 0) * (legacy ? 100 : 1),
        teams,
        benchedIds
      }
    };
  } catch {
    return null;
  }
};

// src/worker/identity.ts
var PROVIDER = "google";
var MAX_NAME = 80;
var MAX_EMAIL = 254;
var NEW_ACCOUNT_PREFIX = "google:";
var clean = (value, limit) => value.trim().slice(0, limit);
var upsertUser = (db, sub, name, email, verified, now) => db.prepare(`INSERT INTO users (user_sub, name, email, email_verified, created_at, updated_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_sub) DO UPDATE SET
         name = CASE WHEN excluded.name <> '' THEN excluded.name ELSE users.name END,
         email = CASE WHEN excluded.email <> '' THEN excluded.email ELSE users.email END,
         email_verified = excluded.email_verified,
         updated_at = excluded.updated_at,
         last_login_at = excluded.last_login_at`).bind(sub, name, email, verified ? 1 : 0, now, now, now);
async function linkableAccount(db, email, verified) {
  if (!verified || !email)
    return null;
  const rows = await db.prepare("SELECT DISTINCT user_sub FROM user_identities WHERE lower(email) = lower(?)").bind(email).all();
  return rows.results.length === 1 ? rows.results[0].user_sub : null;
}
async function resolveIdentity(db, profile, now = Date.now()) {
  const providerSub = profile.sub.trim();
  if (!providerSub)
    throw new Error("Google identity has no subject");
  const email = clean(profile.email, MAX_EMAIL);
  const name = clean(profile.name, MAX_NAME);
  const known = await db.prepare("SELECT user_sub FROM user_identities WHERE provider = ? AND provider_sub = ?").bind(PROVIDER, providerSub).first();
  if (known) {
    await db.batch([
      db.prepare(`UPDATE user_identities
           SET email = ?, email_verified = ?, last_seen_at = ?
           WHERE provider = ? AND provider_sub = ?`).bind(email, profile.emailVerified ? 1 : 0, now, PROVIDER, providerSub),
      upsertUser(db, known.user_sub, name, email, profile.emailVerified, now)
    ]);
    return { sub: known.user_sub, name, email };
  }
  const linked = await linkableAccount(db, email, profile.emailVerified);
  const sub = linked ?? `${NEW_ACCOUNT_PREFIX}${providerSub}`;
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO user_identities
           (provider, provider_sub, user_sub, email, email_verified, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(PROVIDER, providerSub, sub, email, profile.emailVerified ? 1 : 0, now, now),
    upsertUser(db, sub, name, email, profile.emailVerified, now)
  ]);
  return { sub, name, email };
}

// src/worker/limit.ts
var buckets = new Map;
var MAX_BUCKETS = 4096;
var hostPlatform = (env) => env.ASSETS ? "cloudflare" : "vercel";
function clientKey(request, host = "vercel") {
  const header = host === "cloudflare" ? request.headers.get("cf-connecting-ip") : request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for");
  const address = header?.split(",").pop()?.trim().slice(0, 64);
  return address || "local";
}
function allowRequest(key, limit, windowMs = 60000, now = Date.now()) {
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (buckets.size > MAX_BUCKETS) {
    for (const [entry, value] of buckets)
      if (value.resetAt <= now)
        buckets.delete(entry);
    while (buckets.size > MAX_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest === undefined)
        break;
      buckets.delete(oldest);
    }
  }
  return bucket.count <= limit;
}

// src/worker/google.ts
var AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
var TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
var JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
var HANDSHAKE_SECONDS = 10 * 60;
var MAX_RETURN_TO = 512;
var redirectUri = (config) => `${config.origin}/auth/google/callback`;
async function exchangeCode(input) {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: input.code,
      client_id: input.clientId,
      client_secret: input.clientSecret,
      redirect_uri: input.redirectUri,
      grant_type: "authorization_code",
      code_verifier: input.verifier
    })
  });
  if (!response.ok)
    throw new Error(`Google token exchange failed with ${response.status}`);
  const tokens = await response.json();
  if (typeof tokens.id_token !== "string")
    throw new Error("Google returned no ID token");
  const { payload } = await jwtVerify(tokens.id_token, JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: input.clientId
  });
  if (payload.nonce !== input.nonce)
    throw new Error("Google ID token did not match this sign-in");
  if (typeof payload.sub !== "string" || !payload.sub)
    throw new Error("Google ID token had no subject");
  return {
    sub: payload.sub,
    name: typeof payload.name === "string" ? payload.name : "",
    email: typeof payload.email === "string" ? payload.email : "",
    emailVerified: payload.email_verified === true || payload.email_verified === "true"
  };
}
var defaultGoogleDeps = { exchange: exchangeCode };
function safeReturnTo(value) {
  if (!value || value.length > MAX_RETURN_TO)
    return "/";
  if (!value.startsWith("/"))
    return "/";
  if (value.startsWith("//") || value.startsWith("/\\"))
    return "/";
  if (/[\u0000-\u001f\\]/.test(value))
    return "/";
  return value;
}
var handshakeCookie = (value, secure) => cookie(OAUTH_COOKIE, value, { maxAge: HANDSHAKE_SECONDS, secure });
async function freebuffSignOut(request, env, origin) {
  const auth = getAuth(env);
  if (!auth)
    return [];
  try {
    const headers = new Headers(request.headers);
    if (!headers.get("origin"))
      headers.set("origin", origin);
    const inner = new Request(new URL("/auth/freebuff/signout", origin), {
      method: "POST",
      headers
    });
    const response = await auth.wrap(() => new Response(null, { status: 404 }))(inner);
    return response.headers.getSetCookie?.() ?? [];
  } catch {
    return [];
  }
}
function registerGoogleRoutes(app, deps = defaultGoogleDeps) {
  app.get("/auth/google/start", async (c) => {
    const config = googleCredentials(c.env);
    if (!config)
      return c.json({ error: "Google sign-in is not configured." }, 503);
    if (!allowRequest(`google-start:${clientKey(c.req.raw, hostPlatform(c.env))}`, 30, 60000)) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many sign-in attempts. Please try again shortly." }, 429);
    }
    const secure = config.origin.startsWith("https:");
    const state = randomToken(32);
    const verifier = randomToken(32);
    const nonce = randomToken(16);
    const handshake = {
      state,
      verifier,
      nonce,
      returnTo: safeReturnTo(c.req.query("returnTo")),
      exp: Date.now() + HANDSHAKE_SECONDS * 1000
    };
    const url = new URL(AUTH_ENDPOINT);
    url.searchParams.set("client_id", config.clientId);
    url.searchParams.set("redirect_uri", redirectUri(config));
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    url.searchParams.set("nonce", nonce);
    url.searchParams.set("code_challenge", await sha256Base64Url(verifier));
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("prompt", "select_account");
    c.header("Cache-Control", "private, no-store");
    c.header("Set-Cookie", handshakeCookie(await seal(config.secret, handshake), secure));
    return c.redirect(url.toString(), 302);
  });
  app.get("/auth/google/callback", async (c) => {
    const config = googleCredentials(c.env);
    if (!config)
      return c.json({ error: "Google sign-in is not configured." }, 503);
    const secure = config.origin.startsWith("https:");
    const fail = (returnTo) => {
      const target = new URL(safeReturnTo(returnTo), config.origin);
      target.searchParams.set("auth", "error");
      c.header("Cache-Control", "private, no-store");
      c.header("Set-Cookie", clearCookie(OAUTH_COOKIE, secure));
      return c.redirect(target.toString(), 303);
    };
    const pending = await open(config.secret, readCookie(c.req.raw, OAUTH_COOKIE) ?? "");
    if (!pending || !Number.isFinite(pending.exp) || pending.exp <= Date.now())
      return fail("/");
    if (!timingSafeEqual(c.req.query("state") ?? "", pending.state))
      return fail(pending.returnTo);
    const code = c.req.query("code") ?? "";
    if (!code || c.req.query("error"))
      return fail(pending.returnTo);
    if (!c.env.DB)
      return fail(pending.returnTo);
    let profile;
    try {
      profile = await deps.exchange({
        code,
        verifier: pending.verifier,
        nonce: pending.nonce,
        redirectUri: redirectUri(config),
        clientId: config.clientId,
        clientSecret: config.clientSecret
      });
    } catch (problem) {
      console.error("Teammaker: Google sign-in failed", problem instanceof Error ? problem.message : problem);
      return fail(pending.returnTo);
    }
    await ensureSchema(c.env.DB);
    const user = await resolveIdentity(c.env.DB, profile);
    const target = new URL(safeReturnTo(pending.returnTo), config.origin);
    c.header("Cache-Control", "private, no-store");
    c.header("Set-Cookie", clearCookie(OAUTH_COOKIE, secure));
    c.header("Set-Cookie", await issueSession(config.secret, user, secure), { append: true });
    return c.redirect(target.toString(), 303);
  });
  app.post("/auth/google/signout", async (c) => {
    const origin = appOrigin(c.req.raw, c.env);
    if (!origin || !isSameOriginRequest(c.req.raw, origin))
      return c.json({ error: "Cross-origin request refused." }, 403);
    const secure = origin.startsWith("https:");
    const user = await currentUser(c.req.raw, c.env);
    const remembered = await readAccounts(c.req.raw, c.env);
    const secret = c.env.SESSION_SECRET;
    if (secret && user) {
      const kept = forgetAccount(remembered, user.sub);
      if (!sameAccounts(kept, remembered))
        c.header("Set-Cookie", await accountsCookie(kept, secret, secure), {
          append: true
        });
    }
    for (const stale of await freebuffSignOut(c.req.raw, c.env, origin))
      c.header("Set-Cookie", stale, { append: true });
    c.header("Set-Cookie", clearCookie(secure ? "__Host-freebuff_session" : "freebuff_session", secure), { append: true });
    for (const cleared of [
      clearCookie(SESSION_COOKIE, secure),
      clearCookie(OAUTH_COOKIE, secure)
    ])
      c.header("Set-Cookie", cleared, { append: true });
    c.header("Cache-Control", "private, no-store");
    return c.redirect(new URL("/", origin).toString(), 303);
  });
}

// src/shared/text.ts
var UNSAFE_TEXT = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u2028\u2029\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g;
var cleanText = (value) => value.replace(UNSAFE_TEXT, "");

// src/worker/groups.ts
var MAX_GROUPS = 25;
var MAX_BOOKMARKS = 200;
var MAX_MEMBERS = 100;
var MAX_TAGS = 16;
var MAX_GROUP_NAME = 40;
var MAX_TAG_LABEL = 24;
var MAX_TAG_SHORT = 3;
var MAX_EMAIL_LENGTH = 254;
var MAX_REQUEST_NOTE = 280;
var MAX_EMAILS_PER_PLAYER = 10;
var EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var isGroupVisibility = (value) => value === "public" || value === "transparent" || value === "private";
async function loadGroupAccess(db, groupId) {
  const row = await db.prepare(`SELECT rev, visibility, allow_create_requests, allow_represent_requests,
              deleted_at
       FROM groups WHERE id = ?`).bind(groupId).first();
  if (!row)
    return null;
  return {
    rev: row.rev,
    visibility: isGroupVisibility(row.visibility) ? row.visibility : "private",
    allowCreateRequests: row.allow_create_requests !== 0,
    allowRepresentRequests: row.allow_represent_requests !== 0,
    deleted: Boolean(row.deleted_at)
  };
}
var isGroupRole = (value) => value === "owner" || value === "editor" || value === "viewer";
var readEmail = (value) => {
  if (typeof value !== "string")
    return null;
  const email = value.trim().toLowerCase();
  return email.length >= 3 && email.length <= MAX_EMAIL_LENGTH && EMAIL_SHAPE.test(email) && !/[\u0000-\u001f\u007f]/.test(email) ? email : null;
};
var readNote = (value) => {
  if (value === undefined)
    return "";
  if (typeof value !== "string")
    return null;
  const note = cleanText(value.trim()).replace(/\s+/g, " ");
  return note.length <= MAX_REQUEST_NOTE ? note : null;
};
var readGroupName = (value) => {
  if (typeof value !== "string")
    return null;
  const name = cleanText(value.trim());
  return name.length >= 1 && name.length <= MAX_GROUP_NAME ? name : null;
};
var readTagLabel = (value) => {
  if (typeof value !== "string")
    return null;
  const label = cleanText(value.trim()).replace(/\s+/g, " ");
  return label.length >= 1 && label.length <= MAX_TAG_LABEL ? label : null;
};
var readTagShort = (value) => {
  if (value === undefined)
    return "";
  if (typeof value !== "string")
    return null;
  const short = cleanText(value.trim());
  return short.length <= MAX_TAG_SHORT && !/[\u0000-\u001f\u007f]/.test(short) ? short : null;
};
var mapTag = (row) => ({
  id: row.id,
  label: row.label,
  short: row.short,
  sort: row.sort
});
var inviteRef = (row, origin) => {
  if (!row.invite_id)
    return null;
  const revoked = Boolean(row.invite_revoked_at);
  return {
    id: row.invite_id,
    role: row.invite_role === "editor" ? "editor" : "viewer",
    createdAt: row.invite_created_at ?? 0,
    ...revoked ? { revoked: true } : {},
    ...origin && row.invite_token && !revoked ? { url: `${origin}/join/${row.invite_token}` } : {}
  };
};
async function loadMemberPlayers(db, groupId) {
  const rows = await db.prepare(`SELECT DISTINCT r.requester_sub, p.id AS player_id, p.name AS player_name
       FROM group_player_requests r
       JOIN players p
         ON p.group_id = r.group_id AND p.deleted_at IS NULL
        AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
       JOIN group_player_emails e
         ON e.group_id = p.group_id AND e.player_id = p.id AND e.email = r.email
       WHERE r.group_id = ? AND r.status = 'approved'
       ORDER BY p.name ASC, p.id ASC`).bind(groupId).all();
  const players = new Map;
  for (const row of rows.results)
    if (!players.has(row.requester_sub))
      players.set(row.requester_sub, {
        id: row.player_id,
        name: row.player_name
      });
  return players;
}
async function loadTags(db, groupId) {
  const rows = await db.prepare("SELECT id, label, short, sort FROM group_tags WHERE group_id = ? ORDER BY sort ASC, id ASC").bind(groupId).all();
  return rows.results.map(mapTag);
}
async function roleFor(db, groupId, sub) {
  const row = await db.prepare(`SELECT g.owner_sub, m.role FROM groups g
       LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
       WHERE g.id = ? AND g.deleted_at IS NULL`).bind(sub, groupId).first();
  if (!row)
    return null;
  if (row.owner_sub === sub)
    return "owner";
  return row.role === "editor" || row.role === "viewer" ? row.role : null;
}
async function loadGroupDetail(db, groupId, sub, origin, roleOverride, visitor = false) {
  const row = await db.prepare(`SELECT g.id, g.owner_sub, g.owner_name, g.owner_email, g.name, g.k_factor,
              g.visibility, g.allow_create_requests, g.allow_represent_requests,
              g.rev, g.created_at, g.updated_at,
              CASE WHEN g.owner_sub = ? THEN 'owner' ELSE m.role END AS role,
              (SELECT COUNT(*) FROM players p WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS player_count,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) + 1 AS member_count,
              (SELECT CAST(ROUND(AVG(p.elo)) AS INTEGER) FROM players p WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS average_elo
       FROM groups g
       LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
       WHERE g.id = ? AND g.deleted_at IS NULL`).bind(sub, sub, groupId).first();
  if (!row)
    return null;
  const role = roleOverride ?? (row.owner_sub === sub ? "owner" : row.role);
  if (!isGroupRole(role))
    return null;
  const list = [];
  if (!visitor) {
    const shareEmails = role === "owner";
    const connectedPlayers = role === "viewer" ? new Map : await loadMemberPlayers(db, groupId);
    const members = await db.prepare(`SELECT m.user_sub, m.role, m.display_name, m.email, m.created_at,
                i.id AS invite_id, i.role AS invite_role,
                i.created_at AS invite_created_at, i.token AS invite_token,
                i.revoked_at AS invite_revoked_at
         FROM group_members m
         LEFT JOIN group_invites i ON i.id = m.invite_id
         WHERE m.group_id = ? ORDER BY m.created_at ASC, m.user_sub ASC`).bind(groupId).all();
    list.push({
      id: row.owner_sub,
      name: cleanText(row.owner_name || "") || "Owner",
      ...shareEmails ? { email: row.owner_email || undefined } : {},
      role: "owner",
      isYou: row.owner_sub === sub,
      joinedAt: row.created_at,
      ...connectedPlayers.has(row.owner_sub) ? { player: connectedPlayers.get(row.owner_sub) } : {}
    }, ...members.results.map((member) => {
      const invite = inviteRef(member, role === "owner" ? origin : undefined);
      const player = connectedPlayers.get(member.user_sub);
      return {
        id: member.user_sub,
        name: cleanText(member.display_name || "") || "Member",
        ...shareEmails ? { email: member.email || undefined } : {},
        role: member.role === "editor" ? "editor" : "viewer",
        isYou: member.user_sub === sub,
        joinedAt: member.created_at,
        ...role !== "viewer" && invite ? { joinedVia: invite } : {},
        ...player ? { player } : {}
      };
    }));
  }
  return {
    id: row.id,
    name: row.name,
    role,
    kFactor: isKFactor(row.k_factor) ? row.k_factor : DEFAULT_K_FACTOR,
    rev: row.rev,
    playerCount: row.player_count ?? 0,
    memberCount: visitor ? row.member_count ?? 1 : list.length,
    updatedAt: row.updated_at,
    ownerName: cleanText(row.owner_name || "") || "Owner",
    tags: await loadTags(db, groupId),
    members: list,
    visibility: isGroupVisibility(row.visibility) ? row.visibility : "private",
    allowCreateRequests: row.allow_create_requests !== 0,
    allowRepresentRequests: row.allow_represent_requests !== 0,
    visitor,
    averageElo: row.average_elo ?? null
  };
}
async function listGroups(db, sub) {
  const rows = await db.prepare(`SELECT g.id, g.owner_sub, g.owner_name, g.owner_email, g.name, g.k_factor, g.rev,
              g.created_at, g.updated_at,
              CASE WHEN g.owner_sub = ? THEN 'owner' ELSE m.role END AS role,
              (SELECT COUNT(*) FROM players p WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS player_count,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) + 1 AS member_count
       FROM groups g
       LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
       WHERE g.deleted_at IS NULL AND (g.owner_sub = ? OR m.user_sub IS NOT NULL)
       ORDER BY g.updated_at DESC, g.id ASC`).bind(sub, sub, sub).all();
  return rows.results.flatMap((row) => {
    const role = row.owner_sub === sub ? "owner" : row.role;
    if (!isGroupRole(role))
      return [];
    return [
      {
        id: row.id,
        name: row.name,
        role,
        kFactor: isKFactor(row.k_factor) ? row.k_factor : DEFAULT_K_FACTOR,
        rev: row.rev,
        playerCount: row.player_count ?? 0,
        memberCount: row.member_count ?? 1,
        updatedAt: row.updated_at
      }
    ];
  });
}
async function loadBookmarks(db, sub) {
  const rows = await db.prepare(`SELECT b.group_id, b.created_at, b.lost_at, b.noticed_at,
              g.name, g.visibility, g.owner_sub, g.deleted_at,
              m.role AS member_role,
              (SELECT COUNT(*) FROM players p
                WHERE p.group_id = b.group_id AND p.deleted_at IS NULL) AS player_count,
              (SELECT COUNT(*) FROM group_members gm
                WHERE gm.group_id = b.group_id) + 1 AS member_count
       FROM group_bookmarks b
       LEFT JOIN groups g ON g.id = b.group_id
       LEFT JOIN group_members m
         ON m.group_id = b.group_id AND m.user_sub = b.user_sub
       WHERE b.user_sub = ?
       ORDER BY b.created_at DESC, b.group_id ASC`).bind(sub).all();
  const now = Date.now();
  const lost = [];
  const restored = [];
  const bookmarks = rows.results.map((row) => {
    const live = row.name !== null && row.deleted_at === null;
    const role = row.owner_sub === sub ? "owner" : row.member_role === "editor" || row.member_role === "viewer" ? row.member_role : null;
    const listed = row.visibility === "public" || row.visibility === "transparent";
    const accessible = Boolean(live && (role !== null || listed));
    if (accessible && row.lost_at !== null)
      restored.push(row.group_id);
    else if (!accessible && row.lost_at === null)
      lost.push(row.group_id);
    return {
      id: row.group_id,
      name: cleanText(row.name ?? "") || "A group that is no longer available",
      role,
      visibility: isGroupVisibility(row.visibility) ? row.visibility : null,
      accessible,
      ...accessible ? {} : { lostAt: row.lost_at ?? now },
      ...row.noticed_at === null ? {} : { noticedAt: row.noticed_at },
      addedAt: row.created_at,
      playerCount: accessible ? row.player_count : 0,
      memberCount: accessible ? row.member_count : 0
    };
  });
  if (lost.length === 0 && restored.length === 0)
    return bookmarks;
  const statements = [];
  if (lost.length > 0)
    statements.push(db.prepare(`UPDATE group_bookmarks SET lost_at = ?
           WHERE user_sub = ? AND lost_at IS NULL
             AND group_id IN (${lost.map(() => "?").join(", ")})`).bind(now, sub, ...lost));
  if (restored.length > 0)
    statements.push(db.prepare(`UPDATE group_bookmarks SET lost_at = NULL, noticed_at = NULL
           WHERE user_sub = ?
             AND group_id IN (${restored.map(() => "?").join(", ")})`).bind(sub, ...restored));
  await db.batch(statements);
  return bookmarks;
}
var viewerMemberStatement = (db, groupId, user, at) => db.prepare(`INSERT INTO group_members (group_id, user_sub, role, display_name, email, invite_id, created_at, updated_at)
       VALUES (?, ?, 'viewer', ?, ?, NULL, ?, ?)
       ON CONFLICT(group_id, user_sub) DO NOTHING`).bind(groupId, user.sub, cleanText(user.name ?? ""), readEmail(user.email) ?? "", at, at);
var bumpRev = (db, groupId, at = Date.now()) => db.prepare("UPDATE groups SET rev = rev + 1, updated_at = ? WHERE id = ?").bind(at, groupId);
async function createGroup(db, user, name, visibility = "private") {
  const now = Date.now();
  const id = crypto.randomUUID();
  await db.prepare(`INSERT INTO groups (id, owner_sub, owner_name, owner_email, name, k_factor, visibility, rev, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`).bind(id, user.sub, cleanText(user.name ?? ""), readEmail(user.email) ?? "", name, DEFAULT_K_FACTOR, visibility, now, now).run();
  return {
    id,
    name,
    role: "owner",
    kFactor: DEFAULT_K_FACTOR,
    rev: 0,
    playerCount: 0,
    memberCount: 1,
    updatedAt: now
  };
}
async function countOwnedGroups(db, sub) {
  const row = await db.prepare("SELECT COUNT(*) AS total FROM groups WHERE owner_sub = ? AND deleted_at IS NULL").bind(sub).first();
  return row?.total ?? 0;
}
var base64url2 = (bytes) => {
  let binary = "";
  for (const byte of bytes)
    binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
function newInviteToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64url2(bytes);
}
async function hashInviteToken(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function ensureGroupForUser(db, user) {
  const legacy = await db.prepare(`SELECT
        (SELECT COUNT(*) FROM players WHERE owner_sub = ? AND group_id IS NULL) AS players,
        (SELECT COUNT(*) FROM rating_events WHERE owner_sub = ? AND group_id IS NULL) AS events,
        (SELECT COUNT(*) FROM rating_results WHERE owner_sub = ? AND group_id IS NULL) AS results,
        (SELECT COUNT(*) FROM rounds WHERE owner_sub = ? AND group_id IS NULL) AS rounds,
        (SELECT COUNT(*) FROM log_squashes WHERE owner_sub = ? AND group_id IS NULL) AS squashes`).bind(user.sub, user.sub, user.sub, user.sub, user.sub).first();
  const total = (legacy?.players ?? 0) + (legacy?.events ?? 0) + (legacy?.results ?? 0) + (legacy?.rounds ?? 0) + (legacy?.squashes ?? 0);
  if (total === 0)
    return;
  const groupId = `g:${user.sub}`;
  const now = Date.now();
  const settings = await db.prepare("SELECT k_factor FROM settings WHERE owner_sub = ?").bind(user.sub).first();
  const kFactor = settings && isKFactor(settings.k_factor) ? settings.k_factor : DEFAULT_K_FACTOR;
  const used = new Set;
  const tagged = await db.prepare("SELECT tags FROM players WHERE owner_sub = ? AND group_id IS NULL").bind(user.sub).all();
  for (const row of tagged.results) {
    try {
      const tags = JSON.parse(row.tags);
      if (Array.isArray(tags)) {
        for (const tag of tags)
          if (typeof tag === "string")
            used.add(tag);
      }
    } catch {}
  }
  const statements = [
    db.prepare(`INSERT INTO groups (id, owner_sub, owner_name, owner_email, name, k_factor, rev, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
         ON CONFLICT(id) DO NOTHING`).bind(groupId, user.sub, cleanText(user.name ?? ""), readEmail(user.email) ?? "", "My roster", kFactor, now, now)
  ];
  let sort = 0;
  for (const roleId of ROLE_IDS) {
    if (!used.has(roleId))
      continue;
    const role = ROLES.find((entry) => entry.id === roleId);
    statements.push(db.prepare(`INSERT INTO group_tags (group_id, id, label, short, sort, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(group_id, id) DO NOTHING`).bind(groupId, roleId, role.label, role.short, sort, now, now));
    sort += 1;
  }
  for (const table of ["players", "rating_events", "rating_results", "rounds"]) {
    statements.push(db.prepare(`UPDATE ${table} SET group_id = ? WHERE owner_sub = ? AND group_id IS NULL`).bind(groupId, user.sub));
  }
  statements.push(db.prepare(`INSERT INTO group_rating_meta (group_id, legacy_k, created_at)
         SELECT ?, legacy_k, created_at FROM rating_meta WHERE owner_sub = ?
         ON CONFLICT(group_id) DO NOTHING`).bind(groupId, user.sub), db.prepare(`INSERT INTO group_squashes (group_id, removed, squashed_at)
         SELECT ?, removed, squashed_at FROM log_squashes WHERE owner_sub = ?
         ON CONFLICT(group_id) DO NOTHING`).bind(groupId, user.sub));
  await db.batch(statements);
}

// src/worker/groupWrites.ts
var RECEIPT_LIMIT = 32;
var LIFETIME = 24 * 60 * 60 * 1000;
function revisionGuard(db, groupId, revision, actor) {
  const permitted = actor === undefined ? "" : `AND (g.owner_sub = ? OR EXISTS (
    SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.user_sub = ? AND m.role = 'editor'
  ))`;
  return db.prepare(`INSERT INTO group_write_receipts
    (group_id, actor, request_id, fingerprint, revision, status, response, created_at)
    SELECT '', '', '', '', NULL, 0, '', 0 WHERE NOT EXISTS (
      SELECT 1 FROM groups g WHERE g.id = ? AND g.rev = ? AND g.deleted_at IS NULL ${permitted}
    )`).bind(groupId, revision, ...actor === undefined ? [] : [actor, actor]);
}
async function digest(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, "0")).join("");
}
var groupWrite = async (c, next) => {
  const db = c.get("db");
  const groupId = c.get("groupId");
  const actor = c.get("user").sub;
  const base = c.get("access").rev;
  const key = c.req.header("Idempotency-Key");
  const expected = c.req.header("X-Group-Revision");
  if (expected !== undefined && (!/^(0|[1-9]\d*)$/.test(expected) || !Number.isSafeInteger(Number(expected))))
    return c.json({ error: "Invalid group revision." }, 400);
  if (key !== undefined && !/^[a-zA-Z0-9._:-]{8,128}$/.test(key))
    return c.json({ error: "Invalid request ID." }, 400);
  const fingerprint = key && await digest(JSON.stringify([
    c.req.method,
    c.req.path,
    await c.req.text()
  ]));
  const prior = async () => {
    if (!key)
      return null;
    const row = await db.prepare(`SELECT fingerprint, revision, status, response
      FROM group_write_receipts WHERE group_id = ? AND actor = ? AND request_id = ?
      AND created_at >= ?`).bind(groupId, actor, key, Date.now() - LIFETIME).first();
    if (!row)
      return null;
    if (row.fingerprint !== fingerprint)
      return c.json({ code: "request_id_reused", error: "This request ID was used for a different change." }, 409);
    c.header("X-Group-Revision", String(row.revision));
    c.header("Idempotency-Replayed", "true");
    c.header("Content-Type", "application/json; charset=UTF-8");
    return c.body(row.response, row.status);
  };
  const conflict = (revision) => {
    c.header("X-Group-Revision", String(revision));
    return c.json({
      code: "revision_conflict",
      revision,
      error: "Another editor changed this group. Refresh and review your changes before saving."
    }, 409);
  };
  const saved = await prior();
  if (saved)
    return saved;
  if (expected !== undefined && Number(expected) !== base)
    return conflict(base);
  const changes = [];
  c.set("changes", changes);
  c.set("writeAt", Date.now());
  await next();
  const recover = async () => {
    const role = await roleFor(db, groupId, actor);
    if (role !== "owner" && role !== "editor")
      return c.json({ error: "You no longer have permission to edit this group." }, 403);
    const duplicate = await prior();
    if (duplicate)
      return duplicate;
    const now = await db.prepare("SELECT rev FROM groups WHERE id = ? AND deleted_at IS NULL").bind(groupId).first();
    return now && now.rev !== base ? conflict(now.rev) : null;
  };
  if (!c.res.ok) {
    if (c.res.status === 404 || key && c.res.status === 400) {
      const raced = await recover();
      if (raced)
        c.res = raced;
    }
    return;
  }
  const at = Date.now();
  const batch = [revisionGuard(db, groupId, base, actor), ...changes];
  if (key) {
    const body = await c.res.clone().text();
    batch.push(db.prepare(`DELETE FROM group_write_receipts WHERE group_id = ? AND
        (created_at < ? OR revision IN (SELECT revision FROM group_write_receipts
        WHERE group_id = ? ORDER BY revision DESC LIMIT -1 OFFSET ?))`).bind(groupId, at - LIFETIME, groupId, RECEIPT_LIMIT - 1), db.prepare(`INSERT INTO group_write_receipts
        (group_id, actor, request_id, fingerprint, revision, status, response, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(groupId, actor, key, fingerprint, base + 1, c.res.status, body, at));
  }
  batch.push(bumpRev(db, groupId, c.get("writeAt")));
  try {
    await db.batch(batch);
  } catch (error) {
    const raced = await recover();
    if (!raced)
      throw error;
    c.res = raced;
    return;
  }
  c.header("X-Group-Revision", String(base + 1));
};

// src/worker/guest.ts
var GUEST_COOKIE = "tm_guest";
function readGuestToken(request) {
  const header = request.headers.get("Cookie");
  if (!header)
    return null;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0 || part.slice(0, index).trim() !== GUEST_COOKIE)
      continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim()) || null;
    } catch {
      return null;
    }
  }
  return null;
}
function guestCookie(token, secure) {
  return [
    `${GUEST_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    ...secure ? ["Secure"] : []
  ].join("; ");
}

// src/worker/guard.ts
import { isSameOriginRequest as isSameOriginRequest2 } from "@freebuff/auth";
async function preflight(c, authenticate) {
  const user = await authenticate(c.req.raw, c.env);
  if (!user)
    return { ok: false, response: c.json({ error: "Sign in required." }, 401) };
  if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method)) {
    const origin = appOrigin(c.req.raw, c.env);
    if (!origin || !isSameOriginRequest2(c.req.raw, origin))
      return {
        ok: false,
        response: c.json({ error: "Cross-origin request refused." }, 403)
      };
  }
  if (!c.env.DB)
    return {
      ok: false,
      response: c.json({ error: "This app is still being set up. Please try again later." }, 503)
    };
  await ensureSchema(c.env.DB);
  return { ok: true, user, db: c.env.DB };
}
function sessionGuard(authenticate) {
  return async (c, next) => {
    const done = await preflight(c, authenticate);
    if (!done.ok)
      return done.response;
    c.set("user", done.user);
    c.set("db", done.db);
    await next();
  };
}
function groupGuard(authenticate, resolveGuest) {
  return async (c, next) => {
    const read = ["GET", "HEAD", "OPTIONS"].includes(c.req.method);
    const user = await authenticate(c.req.raw, c.env);
    if (!read) {
      const origin = appOrigin(c.req.raw, c.env);
      if (!origin || !isSameOriginRequest2(c.req.raw, origin))
        return c.json({ error: "Cross-origin request refused." }, 403);
    }
    if (!c.env.DB)
      return c.json({ error: "This app is still being set up. Please try again later." }, 503);
    await ensureSchema(c.env.DB);
    const db = c.env.DB;
    const groupId = c.req.param("groupId");
    const access = groupId ? await loadGroupAccess(db, groupId) : null;
    const live = access && !access.deleted ? access : null;
    const listed = Boolean(live && live.visibility !== "private");
    const memberRole = user && groupId && live ? await roleFor(db, groupId, user.sub) : null;
    const guest = !user && groupId && resolveGuest ? await resolveGuest(c.req.raw, db, groupId) : null;
    if (!user && !guest && !listed)
      return c.json({ error: "Sign in required." }, 401);
    const role = memberRole ?? guest?.role ?? (listed ? "viewer" : null);
    if (!role)
      return c.json({ error: "Group not found." }, 404);
    if (!read && guest)
      return c.json({ error: "Guests can view this group. Sign in to make changes." }, 403);
    const write = !["GET", "HEAD", "OPTIONS"].includes(c.req.method);
    if (write && !user)
      return c.json({ error: "Sign in to make changes to this group." }, 401);
    if (write) {
      const after = c.req.path.replace(/^\/api\/groups\/[^/]+/, "");
      const sharing = after.startsWith("/invites") || after.startsWith("/members");
      const deleting = c.req.method === "DELETE" && after === "";
      const requesting = after.startsWith("/player-requests");
      const joining = c.req.method === "POST" && after === "/join";
      const ticketing = c.req.method === "POST" && after === "/realtime-ticket";
      if ((sharing || deleting) && role !== "owner")
        return c.json({ error: "Only the group owner can do that." }, 403);
      if (!sharing && !deleting && !requesting && !joining && !ticketing && role === "viewer")
        return c.json({ error: "You have view-only access to this group." }, 403);
    }
    c.set("user", user ?? { sub: guest?.sub ?? `visitor:${groupId}`, name: guest ? "Guest" : "Visitor" });
    c.set("db", db);
    c.set("role", role);
    c.set("groupId", groupId);
    c.set("guest", Boolean(guest));
    c.set("visitor", !memberRole && !guest);
    c.set("anonymous", !user);
    c.set("access", access);
    if (read && live)
      c.header("X-Group-Revision", String(live.rev));
    await next();
  };
}

// src/worker/realtime.ts
async function realtimeRoom(groupId) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(groupId));
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `group:${hex.slice(0, 40)}`;
}
var hub = (env) => env.REALTIME ? env.REALTIME.get(env.REALTIME.idFromName("hub")) : null;
async function call(env, path, body) {
  const stub = hub(env);
  if (!stub)
    throw new Error("Realtime is not configured.");
  const response = await stub.fetch(new Request(`https://realtime${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }));
  if (!response.ok)
    throw new Error(`Realtime request failed (${response.status}).`);
  return response;
}
function mintRealtimeTicket(env, input) {
  return call(env, "/ticket", {
    room: input.room,
    userId: input.userId,
    origin: input.origin,
    publish: false,
    presence: true
  }).then((response) => response.json());
}
async function publishGroupRev(env, room, rev) {
  await call(env, "/publish", { room, event: "group-rev", data: { rev } });
}

// src/worker/players.ts
var ROSTER_LIMIT = 200;
var MAX_BATCH = 50;
var MAX_USERNAME = 32;
var readName = (value) => {
  if (typeof value !== "string")
    return null;
  const name = cleanText(value.trim());
  return name.length >= 1 && name.length <= 40 ? name : null;
};
var readUsername = (value) => {
  if (typeof value !== "string")
    return null;
  const username = cleanText(value.trim());
  return username.length <= MAX_USERNAME && !/[\u0000-\u001f\u007f]/.test(username) ? username : null;
};
var readSkill = (value) => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10 ? value : null;
var readElo = (value) => typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 1000 ? value : null;
var readTags = (value, allowed) => {
  if (value === undefined)
    return [];
  if (!Array.isArray(value) || value.length > MAX_TAGS)
    return null;
  for (const item of value)
    if (typeof item !== "string" || !allowed.includes(item))
      return null;
  return normalizeTags(value, allowed);
};
function readDrafts(body, allowedTags) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return null;
  const record = body;
  const list = "players" in record ? record.players : [record];
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_BATCH)
    return null;
  const drafts = [];
  for (const item of list) {
    if (!item || typeof item !== "object" || Array.isArray(item))
      return null;
    const entry = item;
    if (Object.keys(entry).some((key) => key !== "name" && key !== "username" && key !== "skill" && key !== "tags" && key !== "startingElo"))
      return null;
    const name = readName(entry.name);
    const username = entry.username === undefined ? "" : readUsername(entry.username);
    const skill = readSkill(entry.skill);
    const tags = readTags(entry.tags, allowedTags);
    if (!name || username === null || skill === null || !tags)
      return null;
    const startingElo = entry.startingElo === undefined ? skill * 100 : readElo(entry.startingElo);
    if (startingElo === null || skillFromElo(startingElo) !== skill)
      return null;
    drafts.push({ name, username, skill, tags, startingElo });
  }
  return drafts;
}
function playerStatements(db, groupId, sub, drafts, at, eloFor = (draft) => draft.startingElo ?? clampElo(draft.skill * 100)) {
  const players = drafts.map((draft, index) => {
    const elo = clampElo(eloFor(draft, index));
    return {
      id: crypto.randomUUID(),
      name: draft.name,
      username: draft.username,
      skill: skillFromElo(elo),
      elo,
      tags: draft.tags,
      createdAt: at + index,
      updatedAt: at + index
    };
  });
  const statements = players.map((player) => db.prepare("INSERT INTO players (id, owner_sub, group_id, name, username, skill, elo, base_elo, tags, sitting_out, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)").bind(player.id, sub, groupId, player.name, player.username ?? "", player.skill, player.elo, player.elo, JSON.stringify(player.tags), player.createdAt, player.updatedAt));
  return { players, statements };
}

// src/worker/profiles.ts
var readStats = (value) => {
  try {
    return normalizeBaseline(JSON.parse(value));
  } catch {
    return null;
  }
};
async function loadProfileBaseline(db, groupId, playerId) {
  const row = await db.prepare("SELECT stats FROM group_player_profiles WHERE group_id = ? AND player_id = ?").bind(groupId, playerId).first();
  return row ? readStats(row.stats) : null;
}
async function loadPlayerProfile(db, groupId, playerId, events, squashed) {
  const player = await db.prepare("SELECT id, name, username, elo, tags, created_at, deleted_at FROM players WHERE id = ? AND group_id = ?").bind(playerId, groupId).first();
  if (!player)
    return null;
  const [tags, roster, baseline] = await Promise.all([
    loadTags(db, groupId),
    db.prepare("SELECT id, username, deleted_at FROM players WHERE group_id = ?").bind(groupId).all(),
    loadProfileBaseline(db, groupId, playerId)
  ]);
  const usernames = {};
  for (const row of roster.results)
    if (row.username)
      usernames[row.id] = row.username;
  return {
    player: {
      id: player.id,
      name: player.name,
      username: player.username ?? "",
      elo: player.elo,
      skill: skillFromElo(player.elo),
      tags: parseTags(player.tags, tags.map((tag) => tag.id)),
      archived: Boolean(player.deleted_at),
      joinedAt: player.created_at
    },
    tags,
    ...deriveProfile({
      playerId,
      events,
      baseline,
      currentElo: player.elo,
      rosterIds: roster.results.filter((row) => row.deleted_at === null).map((row) => row.id),
      usernames,
      squashed
    })
  };
}
async function foldProfileBaselines(db, groupId, events, at) {
  if (events.length === 0)
    return [];
  const existing = await db.prepare("SELECT player_id, stats FROM group_player_profiles WHERE group_id = ?").bind(groupId).all();
  const known = new Map(existing.results.map((row) => [row.player_id, readStats(row.stats)]));
  const ids = new Set;
  for (const event of events) {
    if (event.kind === "adjust") {
      ids.add(event.playerId);
      continue;
    }
    for (const team of event.teams)
      for (const player of team.players)
        if (player.tracked && player.id)
          ids.add(player.id);
  }
  return [...ids].map((id) => db.prepare(`INSERT INTO group_player_profiles (group_id, player_id, stats, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(group_id, player_id)
         DO UPDATE SET stats = excluded.stats, updated_at = excluded.updated_at`).bind(groupId, id, JSON.stringify(foldProfile(events, id, known.get(id) ?? null)), at));
}

// src/shared/security.ts
var SECURITY_HEADERS = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'",
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self' data:",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "object-src 'none'"
  ].join("; "),
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()"
};
var DEV_SECURITY_HEADERS = {
  ...SECURITY_HEADERS,
  "Content-Security-Policy": SECURITY_HEADERS["Content-Security-Policy"].replace("script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'", "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'").replace("connect-src 'self' data:", "connect-src 'self' data: ws://127.0.0.1:* ws://localhost:*")
};

// src/worker/app.ts
var MAX_LABEL = 60;
var MAX_REASON = 80;
var SQUASH_KEEP = 500;
var MATCH_ERROR = "A match needs two to eight teams, damage for every player, a winner and at least one player from your roster.";
var LOG_FULL_ERROR = `The log holds ${MAX_EVENTS} events. Delete one to add another.`;
var readRole = (value) => value === "editor" || value === "viewer" ? value : null;
function readClaim(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return null;
  const record = value;
  if (record.kind === "link") {
    if (Object.keys(record).some((key) => key !== "kind" && key !== "playerId"))
      return null;
    if (typeof record.playerId !== "string" || record.playerId.length < 1 || record.playerId.length > 64)
      return null;
    return { kind: "link", playerId: record.playerId };
  }
  if (record.kind === "create") {
    if (Object.keys(record).some((key) => key !== "kind" && key !== "name" && key !== "username"))
      return null;
    const name = readName(record.name);
    const username = readUsername(record.username);
    if (!name || !username)
      return null;
    return { kind: "create", name, username };
  }
  return null;
}
function readClaimDraft(body, user) {
  if (Object.keys(body).some((key) => key !== "claim" && key !== "note" && key !== "email"))
    return { draft: null, error: "Choose a player to connect." };
  const claim = readClaim(body.claim);
  if (!claim)
    return {
      draft: null,
      error: "Choose a player from the roster, or add one with a name and username."
    };
  const note = readNote(body.note);
  if (note === null)
    return {
      draft: null,
      error: `A note is up to ${MAX_REQUEST_NOTE} characters.`
    };
  const accountEmail = typeof user.email === "string" && user.email.trim() ? user.email : null;
  const supplied = typeof body.email === "string" ? body.email.trim() : "";
  const email = accountEmail ? readEmail(accountEmail) : readEmail(body.email);
  if (!email)
    return {
      draft: null,
      error: accountEmail ? "Your account email cannot be used for this request." : supplied ? "That does not look like an email address." : "Enter the email to connect before sending the request."
    };
  return { draft: { claim, note, email }, error: "" };
}
function readMatchInput(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return null;
  const record = value;
  if (Object.keys(record).some((key) => key !== "label" && key !== "teams" && key !== "winner"))
    return null;
  const label = record.label === undefined ? "" : typeof record.label === "string" && record.label.trim().length <= MAX_LABEL ? cleanText(record.label.trim()) : null;
  if (label === null)
    return null;
  if (!Array.isArray(record.teams) || record.teams.length < 2 || record.teams.length > MAX_MATCH_TEAMS)
    return null;
  const seen = new Set;
  const teams = [];
  let tracked = 0;
  let totalDamage = 0;
  for (const rawTeam of record.teams) {
    if (!rawTeam || typeof rawTeam !== "object" || Array.isArray(rawTeam))
      return null;
    const team = rawTeam;
    if (Object.keys(team).some((key) => key !== "players"))
      return null;
    if (!Array.isArray(team.players) || team.players.length < 1 || team.players.length > MAX_MATCH_PLAYERS)
      return null;
    const players = [];
    for (const rawPlayer of team.players) {
      if (!rawPlayer || typeof rawPlayer !== "object" || Array.isArray(rawPlayer))
        return null;
      const player = rawPlayer;
      if (Object.keys(player).some((key) => key !== "id" && key !== "name" && key !== "damage" && key !== "tracked"))
        return null;
      if (typeof player.id !== "string" || player.id.length < 1 || player.id.length > 64 || seen.has(player.id))
        return null;
      seen.add(player.id);
      const name = readName(player.name);
      if (!name)
        return null;
      if (typeof player.damage !== "number" || !Number.isInteger(player.damage) || player.damage < 0 || player.damage > MAX_DAMAGE)
        return null;
      if (typeof player.tracked !== "boolean")
        return null;
      if (player.tracked)
        tracked++;
      totalDamage += player.damage;
      players.push({
        id: player.id,
        name,
        damage: player.damage,
        tracked: player.tracked
      });
    }
    teams.push({ players });
  }
  if (tracked === 0 || totalDamage === 0)
    return null;
  if (typeof record.winner !== "number" || !Number.isInteger(record.winner) || record.winner < 0 || record.winner >= teams.length)
    return null;
  return { label, teams, winner: record.winner };
}
async function loadEvents(db, groupId, strict = false) {
  const rows = await db.prepare("SELECT id, position, kind, payload, created_at, updated_at FROM rating_events WHERE group_id = ? ORDER BY position ASC, created_at ASC, id ASC").bind(groupId).all();
  const events = [];
  for (const row of rows.results) {
    let payload;
    try {
      payload = JSON.parse(row.payload);
    } catch {
      continue;
    }
    if (row.kind === "match")
      events.push({
        id: row.id,
        position: row.position,
        kind: "match",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        payload
      });
    else if (row.kind === "adjust")
      events.push({
        id: row.id,
        position: row.position,
        kind: "adjust",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        payload
      });
  }
  if (strict && events.length !== rows.results.length)
    throw new Error("The rating log contains unreadable events.");
  return events;
}
async function getKFactor(db, groupId) {
  const row = await db.prepare("SELECT k_factor FROM groups WHERE id = ? AND deleted_at IS NULL").bind(groupId).first();
  return row && isKFactor(row.k_factor) ? row.k_factor : DEFAULT_K_FACTOR;
}
async function getLegacyK(db, groupId, currentK) {
  const row = await db.prepare("SELECT legacy_k FROM group_rating_meta WHERE group_id = ?").bind(groupId).first();
  return row && isKFactor(row.legacy_k) ? row.legacy_k : currentK;
}
function pinLegacyK(db, groupId, legacyK) {
  return db.prepare("INSERT INTO group_rating_meta (group_id, legacy_k, created_at) VALUES (?, ?, ?) ON CONFLICT(group_id) DO NOTHING").bind(groupId, legacyK, Date.now());
}
async function loadPlayers(db, groupId, allowedTags, includeEmails = true) {
  const result = await db.prepare("SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at FROM players WHERE group_id = ? AND deleted_at IS NULL ORDER BY created_at ASC, id ASC").bind(groupId).all();
  const emails = includeEmails ? await loadEmailMap(db, groupId) : new Map;
  return result.results.map((row) => mapPlayer(row, allowedTags, emails.get(row.id) ?? []));
}
async function loadPlayerEmailList(db, groupId, playerId) {
  const rows = await db.prepare("SELECT email FROM group_player_emails WHERE group_id = ? AND player_id = ? ORDER BY email ASC").bind(groupId, playerId).all();
  return rows.results.map((row) => row.email);
}
async function loadEmailMap(db, groupId) {
  const rows = await db.prepare("SELECT player_id, email FROM group_player_emails WHERE group_id = ? ORDER BY email ASC").bind(groupId).all();
  const map = new Map;
  for (const row of rows.results) {
    const emails = map.get(row.player_id);
    if (emails)
      emails.push(row.email);
    else
      map.set(row.player_id, [row.email]);
  }
  return map;
}
var linkEmailStatement = (db, groupId, playerId, email, sub, at) => db.prepare("INSERT INTO group_player_emails (group_id, player_id, email, added_by_sub, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(group_id, player_id, email) DO NOTHING").bind(groupId, playerId, email, sub, at);
var mapRequest = (row, sub, origin) => {
  const joinedVia = inviteRef(row, origin);
  return {
    id: row.id,
    kind: row.kind === "create" ? "create" : "link",
    playerId: row.player_id,
    playerName: row.player_name ?? null,
    name: row.name,
    username: row.username,
    email: row.email,
    note: row.note,
    requesterName: cleanText(row.requester_name) || "Member",
    isYou: row.requester_sub === sub,
    createdAt: row.created_at,
    ...joinedVia ? { joinedVia } : {}
  };
};
async function filePlayerRequest(db, groupId, user, draft, at, inviteId = null) {
  if (draft.claim.kind === "link") {
    const player = await db.prepare("SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(draft.claim.playerId, groupId).first();
    if (!player)
      return {
        ok: false,
        error: "That player is no longer on this roster.",
        status: 404
      };
    const linked = await db.prepare("SELECT 1 AS found FROM group_player_emails WHERE group_id = ? AND player_id = ? AND email = ?").bind(groupId, draft.claim.playerId, draft.email).first();
    if (linked)
      return { ok: true, request: null };
  }
  const pending = await db.prepare("SELECT id FROM group_player_requests WHERE group_id = ? AND requester_sub = ? AND status = 'pending'").bind(groupId, user.sub).first();
  if (pending)
    return {
      ok: false,
      error: "You already have a player request waiting for an editor.",
      status: 409
    };
  const id = crypto.randomUUID();
  return {
    ok: true,
    request: {
      id,
      statement: db.prepare(`INSERT INTO group_player_requests (id, group_id, requester_sub, requester_name, email, kind, player_id, name, username, note, invite_id, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`).bind(id, groupId, user.sub, cleanText(user.name ?? ""), draft.email, draft.claim.kind, draft.claim.kind === "link" ? draft.claim.playerId : null, draft.claim.kind === "create" ? draft.claim.name : null, draft.claim.kind === "create" ? draft.claim.username : null, draft.note, inviteId, at, at)
    }
  };
}
async function applyPlayerRequest(db, groupId, row, at) {
  if (row.kind === "link") {
    if (!row.player_id)
      return { ok: false, error: "That request has no player.", status: 400 };
    const player = await db.prepare("SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(row.player_id, groupId).first();
    if (!player)
      return {
        ok: false,
        error: "That player is no longer on the roster, so the request cannot be applied.",
        status: 409
      };
    return {
      ok: true,
      playerId: row.player_id,
      statements: [
        linkEmailStatement(db, groupId, row.player_id, row.email, row.requester_sub, at)
      ]
    };
  }
  const name = row.name;
  const username = row.username;
  if (!name || !username)
    return {
      ok: false,
      error: "That request is missing a display name or username.",
      status: 400
    };
  const existing = await db.prepare("SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL").bind(groupId).first();
  if ((existing?.total ?? 0) + 1 > ROSTER_LIMIT)
    return { ok: false, error: "A roster holds up to 200 players.", status: 400 };
  const id = crypto.randomUUID();
  return {
    ok: true,
    playerId: id,
    statements: [
      db.prepare("INSERT INTO players (id, owner_sub, group_id, name, username, skill, elo, base_elo, tags, sitting_out, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, 0, ?, ?)").bind(id, row.requester_sub, groupId, name, username, skillFromElo(0), "[]", at, at),
      linkEmailStatement(db, groupId, id, row.email, row.requester_sub, at)
    ]
  };
}
async function nextPosition(db, groupId) {
  const row = await db.prepare("SELECT COALESCE(MAX(position), -1) + 1 AS next FROM rating_events WHERE group_id = ?").bind(groupId).first();
  return row?.next ?? 0;
}
async function findEvent(db, groupId, id) {
  return db.prepare("SELECT id, position, kind, payload, created_at, updated_at FROM rating_events WHERE id = ? AND group_id = ?").bind(id, groupId).first();
}
function appendEvent(db, groupId, actor, event) {
  return db.prepare("INSERT INTO rating_events (id, owner_sub, group_id, position, kind, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(event.id, actor, groupId, event.position, event.kind, JSON.stringify(event.payload), event.createdAt, event.updatedAt);
}
var insertResultSql = "INSERT INTO rating_results (event_id, owner_sub, group_id, slot, player_id, name, elo_before, elo_after, delta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
async function replayRatings(db, groupId, planned, changed) {
  const players = await db.prepare("SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at, base_elo, deleted_at FROM players WHERE group_id = ? ORDER BY created_at ASC, id ASC").bind(groupId).all();
  if (changed) {
    const row = players.results.find((player) => player.id === changed.id);
    if (row)
      Object.assign(row, changed);
  }
  const events = Array.isArray(planned) ? planned : planned(await loadEvents(db, groupId, true));
  const kFactor = await getKFactor(db, groupId);
  const legacyK = await getLegacyK(db, groupId, kFactor);
  const roster = players.results.map((player) => ({
    id: player.id,
    name: player.name,
    baseElo: player.base_elo
  }));
  const { elos, outcomes } = replay(events, roster, kFactor, legacyK);
  return { players, events, elos, outcomes };
}
async function previewRatings(c, events, from) {
  const db = c.get("db");
  const groupId = c.get("groupId");
  const revision = c.get("access").rev;
  const { players, elos } = await replayRatings(db, groupId, events);
  const latest = await db.prepare("SELECT rev FROM groups WHERE id = ? AND deleted_at IS NULL").bind(groupId).first();
  if (latest?.rev !== revision)
    return c.json({ error: "Group changed during preview. Refresh and review again." }, 409);
  const changes = [];
  for (const player of players.results) {
    const after = elos.get(player.id) ?? player.elo;
    if (after !== player.elo)
      changes.push({
        id: player.id,
        name: player.name,
        before: player.elo,
        after,
        archived: player.deleted_at != null
      });
  }
  changes.sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before));
  c.header("Cache-Control", "no-store");
  return c.json({ revision, changes, replayed: events.filter((e) => e.position >= from).length });
}
async function recompute(db, groupId, from, statements, planned, changed) {
  const { players, events, elos, outcomes } = await replayRatings(db, groupId, planned, changed);
  const owner = await db.prepare("SELECT owner_sub FROM groups WHERE id = ?").bind(groupId).first();
  const ownerSub = owner?.owner_sub ?? groupId;
  for (const player of players.results) {
    const elo = elos.get(player.id) ?? player.elo;
    const skill = skillFromElo(elo);
    if (elo !== player.elo || skill !== player.skill)
      statements.push(db.prepare("UPDATE players SET elo = ?, skill = ? WHERE id = ? AND group_id = ?").bind(elo, skill, player.id, groupId));
  }
  statements.push(db.prepare("DELETE FROM rating_results WHERE group_id = ? AND event_id IN (SELECT id FROM rating_events WHERE group_id = ? AND position >= ?)").bind(groupId, groupId, from));
  const names = new Map(players.results.map((player) => [player.id, player.name]));
  for (const event of events) {
    if (event.position < from)
      continue;
    const outcome = outcomes.get(event.id);
    if (!outcome)
      continue;
    if (outcome.kind === "match") {
      outcome.result.teams.forEach((team, teamIndex) => {
        team.players.forEach((player, slot) => {
          statements.push(db.prepare(insertResultSql).bind(event.id, ownerSub, groupId, `${teamIndex}:${slot}`, player.id, player.name, player.eloBefore, player.eloAfter, player.delta));
        });
      });
      continue;
    }
    const { playerId, eloBefore, eloAfter } = outcome.result;
    statements.push(db.prepare(insertResultSql).bind(event.id, ownerSub, groupId, "0", playerId, names.get(playerId) ?? "", eloBefore, eloAfter, eloAfter - eloBefore));
  }
  const tags = await loadTags(db, groupId);
  const allowed = tags.map((tag) => tag.id);
  const emails = await loadEmailMap(db, groupId);
  return players.results.filter((player) => !player.deleted_at).map((player) => mapPlayer({
    ...player,
    elo: elos.get(player.id) ?? player.elo,
    skill: skillFromElo(elos.get(player.id) ?? player.elo)
  }, allowed, emails.get(player.id) ?? []));
}
async function countEvents(db, groupId) {
  const row = await db.prepare("SELECT COUNT(*) AS total FROM rating_events WHERE group_id = ?").bind(groupId).first();
  return row?.total ?? 0;
}
async function compactLog(db, groupId, keep = SQUASH_KEEP, pending) {
  const start = pending ? null : await db.prepare("SELECT rev FROM groups WHERE id = ?").bind(groupId).first();
  const events = await loadEvents(db, groupId, true);
  if (events.length <= keep)
    return { removed: 0, kept: events.length };
  let cut = events.length - keep;
  for (;; ) {
    const priors = priorMatchCounts(events.slice(cut));
    let unsafe = -1;
    for (let index = events.length - 1;index >= cut; index -= 1) {
      const event = events[index];
      if (event.kind !== "match")
        continue;
      if (!usesProvisionalK(eventFormula(event.payload)))
        continue;
      const before = priors.get(event.id);
      if (!before)
        continue;
      let provisional = false;
      for (const count of before.values())
        if (count < PROVISIONAL_MATCHES)
          provisional = true;
      if (!provisional)
        continue;
      unsafe = index;
      break;
    }
    if (unsafe < 0)
      break;
    cut = unsafe + 1;
  }
  if (events.length - cut < Math.min(keep, PROVISIONAL_MATCHES))
    return { removed: 0, kept: events.length };
  const players = await db.prepare("SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at, base_elo, deleted_at FROM players WHERE group_id = ? ORDER BY created_at ASC, id ASC").bind(groupId).all();
  const kFactor = await getKFactor(db, groupId);
  const legacyK = await getLegacyK(db, groupId, kFactor);
  const roster = players.results.map((player) => ({
    id: player.id,
    name: player.name,
    baseElo: player.base_elo
  }));
  const prefix = events.slice(0, cut);
  const { elos, outcomes } = replay(prefix, roster, kFactor, legacyK);
  const oldest = `(SELECT id FROM rating_events WHERE group_id = ? ORDER BY position ASC, created_at ASC, id ASC LIMIT ${cut})`;
  const statements = [];
  for (const player of players.results) {
    const anchor = elos.get(player.id) ?? player.base_elo;
    if (anchor === player.base_elo)
      continue;
    statements.push(db.prepare("UPDATE players SET base_elo = ? WHERE id = ? AND group_id = ?").bind(anchor, player.id, groupId));
  }
  statements.push(...await foldProfileBaselines(db, groupId, viewsFromOutcomes(prefix, outcomes), Date.now()), db.prepare(`DELETE FROM rating_results WHERE group_id = ? AND event_id IN ${oldest}`).bind(groupId, groupId), db.prepare(`DELETE FROM rating_events WHERE id IN ${oldest}`).bind(groupId), db.prepare("INSERT INTO group_squashes (group_id, removed, squashed_at) VALUES (?, ?, ?) ON CONFLICT(group_id) DO UPDATE SET removed = group_squashes.removed + excluded.removed, squashed_at = excluded.squashed_at").bind(groupId, cut, Date.now()));
  if (pending)
    pending.push(...statements);
  else {
    if (!start)
      throw new Error("Group unavailable.");
    await db.batch([revisionGuard(db, groupId, start.rev), ...statements, bumpRev(db, groupId)]);
  }
  return { removed: cut, kept: events.length - cut };
}
async function makeRoom(db, groupId, pending) {
  if (await countEvents(db, groupId) < MAX_EVENTS)
    return true;
  const { removed } = await compactLog(db, groupId, SQUASH_KEEP, pending);
  return removed > 0;
}
async function matchViews(db, groupId, page) {
  const events = page?.visible ?? await loadEvents(db, groupId);
  if (!events.length)
    return [];
  const rows = await db.prepare(`SELECT event_id, slot, player_id, name, elo_before, elo_after, delta
       FROM rating_results WHERE group_id = ? AND event_id IN (
         SELECT id FROM rating_events WHERE group_id = ? AND position BETWEEN ? AND ?
       )`).bind(groupId, groupId, events[0].position, events[events.length - 1].position).all();
  const results = new Map(rows.results.map((row) => [`${row.event_id}|${row.slot}`, row]));
  const legacyK = page && events.some((event) => event.kind === "match" && (eventFormula(event.payload) === 1 || !isKFactor(event.payload.k))) ? await getLegacyK(db, groupId, page.kFactor) : DEFAULT_K_FACTOR;
  const priors = page && events.some((event) => event.kind === "match" && usesProvisionalK(eventFormula(event.payload))) ? priorMatchCounts(page.log) : undefined;
  const breakdown = (event) => {
    const ratings = new Map;
    event.payload.teams.forEach((team, teamIndex) => team.players.forEach((player, slot) => {
      if (!player.tracked)
        return;
      const row = results.get(`${event.id}|${teamIndex}:${slot}`);
      if (row)
        ratings.set(player.id, row.elo_before);
    }));
    const formula = eventFormula(event.payload);
    const eventK = formula !== 1 && isKFactor(event.payload.k) ? event.payload.k : legacyK;
    return rateMatch(event.payload, ratings, eventK, {
      formula,
      priorMatches: priors?.get(event.id)
    }).result;
  };
  return events.map((event) => {
    if (event.kind === "adjust") {
      const row = results.get(`${event.id}|0`);
      return {
        id: event.id,
        kind: "adjust",
        position: event.position,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        playerId: event.payload.playerId,
        name: row?.name ?? "",
        reason: cleanText(event.payload.reason),
        eloBefore: row?.elo_before ?? event.payload.elo,
        eloAfter: row?.elo_after ?? event.payload.elo,
        delta: row?.delta ?? 0
      };
    }
    const rated = page ? breakdown(event) : undefined;
    const teams = event.payload.teams.map((team, teamIndex) => ({
      players: team.players.map((player, slot) => {
        const row = results.get(`${event.id}|${teamIndex}:${slot}`);
        return {
          id: player.tracked ? player.id : null,
          name: row?.name ?? player.name,
          damage: player.damage,
          tracked: player.tracked,
          elo: row?.elo_before ?? 0,
          eloBefore: row?.elo_before ?? 0,
          eloAfter: row?.elo_after ?? 0,
          delta: row?.delta ?? 0,
          breakdown: rated?.teams[teamIndex]?.players[slot]?.breakdown
        };
      })
    }));
    return {
      id: event.id,
      kind: "match",
      position: event.position,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      label: event.payload.label,
      winner: event.payload.winner,
      ...eventFormula(event.payload) === PLACEMENT_FORMULA ? {
        placement: true,
        places: isPlacement(event.payload.places, teams.length) ? event.payload.places : undefined
      } : {},
      teams
    };
  });
}
async function trackedIdsExist(db, groupId, ids, includeArchived = false) {
  if (ids.length === 0)
    return true;
  const rows = await db.prepare(`SELECT id FROM players WHERE group_id = ?${includeArchived ? "" : " AND deleted_at IS NULL"} AND id IN (${ids.map(() => "?").join(", ")})`).bind(groupId, ...ids).all();
  return rows.results.length === new Set(ids).size;
}
function createApp(authenticate = currentUser, google = defaultGoogleDeps) {
  const app = new Hono;
  app.use("*", async (c, next) => {
    const headers = isLocalPreview(c.req.raw, c.env) ? DEV_SECURITY_HEADERS : SECURITY_HEADERS;
    for (const [name, value] of Object.entries(headers))
      c.header(name, value);
    await next();
  });
  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "private, no-store");
    await next();
  });
  app.use("/api/*", bodyLimit({
    maxSize: 64 * 1024,
    onError: (c) => c.json({ error: "Request is too large." }, 413)
  }));
  app.use("/api/health", async (c, next) => {
    if (!allowRequest(`health:${clientKey(c.req.raw, hostPlatform(c.env))}`, 120, 60000)) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
    await next();
  });
  app.get("/api/health", async (c) => {
    c.header("Cache-Control", "private, no-store");
    const db = c.env.DB;
    if (!db)
      return c.json({ ok: true, database: "unconfigured" });
    try {
      await db.prepare("SELECT 1 AS ok").first();
      const tables = await db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (${REQUIRED_TABLES.map((table) => `'${table}'`).join(", ")})`).all();
      return c.json({
        ok: true,
        database: "ok",
        schema: tables.results.length === REQUIRED_TABLES.length ? "ready" : "missing"
      });
    } catch (error) {
      console.error("Teammaker: database health check failed", error instanceof Error ? error.message : error);
      return c.json({ ok: false, database: "unreachable" }, 503);
    }
  });
  app.use("/api/gallery", async (c, next) => {
    if (!allowRequest(`gallery:${clientKey(c.req.raw, hostPlatform(c.env))}`, 60, 60000)) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
    await next();
  });
  app.get("/api/gallery", async (c) => {
    const db = c.env.DB;
    if (!db)
      return c.json({ error: "The gallery is still being set up." }, 503);
    await ensureSchema(db);
    const raw = (c.req.query("q") ?? "").trim();
    const query = cleanText(raw).replace(/\s+/g, " ").slice(0, 40);
    const offsetRaw = Number(c.req.query("offset") ?? 0);
    const offset = Number.isInteger(offsetRaw) && offsetRaw >= 0 ? Math.min(offsetRaw, 500) : 0;
    const pattern = `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
    const rows = await db.prepare(`SELECT g.id, g.name, g.visibility, g.owner_name, g.updated_at,
                (SELECT COUNT(*) FROM players p
                  WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS player_count,
                (SELECT COUNT(*) FROM group_members m
                  WHERE m.group_id = g.id) + 1 AS member_count
         FROM groups g
         WHERE g.deleted_at IS NULL AND g.visibility IN ('public', 'transparent')
           AND (? = '' OR g.name LIKE ? ESCAPE '\\'
                OR g.owner_name LIKE ? ESCAPE '\\'
                OR EXISTS (SELECT 1 FROM players p
                            WHERE p.group_id = g.id AND p.deleted_at IS NULL
                              AND p.name LIKE ? ESCAPE '\\')
                OR EXISTS (SELECT 1 FROM group_tags t
                            WHERE t.group_id = g.id AND t.label LIKE ? ESCAPE '\\'))
         ORDER BY g.updated_at DESC, g.id ASC
         LIMIT 24 OFFSET ?`).bind(query, pattern, pattern, pattern, pattern, offset).all();
    const ids = rows.results.map((row) => row.id);
    const labels = new Map;
    if (ids.length > 0) {
      const tags = await db.prepare(`SELECT group_id, label FROM group_tags
           WHERE group_id IN (${ids.map(() => "?").join(", ")})
           ORDER BY sort ASC, id ASC`).bind(...ids).all();
      for (const tag of tags.results) {
        const list = labels.get(tag.group_id) ?? [];
        list.push(tag.label);
        labels.set(tag.group_id, list);
      }
    }
    return c.json({
      groups: rows.results.map((row) => ({
        id: row.id,
        name: row.name,
        ownerName: cleanText(row.owner_name || "") || "Owner",
        visibility: row.visibility === "public" ? "public" : "transparent",
        playerCount: row.player_count,
        memberCount: row.member_count,
        tags: labels.get(row.id) ?? [],
        updatedAt: row.updated_at
      })),
      nextOffset: rows.results.length === 24 ? offset + 24 : null
    });
  });
  app.get("/api/session", async (c) => {
    const user = await authenticate(c.req.raw, c.env);
    let guest = null;
    const token = user ? null : readGuestToken(c.req.raw);
    if (token && c.env.DB) {
      await ensureSchema(c.env.DB);
      const invite = await loadInvite(c.env.DB, token);
      if (invite)
        guest = { groupId: invite.groupId, name: invite.name };
    }
    const origin = appOrigin(c.req.raw, c.env) ?? "";
    const refreshed = await refreshSession(c.req.raw, c.env, origin.startsWith("https:"));
    if (refreshed)
      c.header("Set-Cookie", refreshed);
    const remembered = await readAccounts(c.req.raw, c.env);
    const accounts = user ? rememberAccount(remembered, user) : remembered;
    const secret = c.env.SESSION_SECRET;
    if (secret && user && !sameAccounts(accounts, remembered))
      c.header("Set-Cookie", await accountsCookie(accounts, secret, origin.startsWith("https:")), { append: true });
    return c.json({
      user,
      mode: authMode(c.req.raw, c.env),
      database: Boolean(c.env.DB),
      realtime: Boolean(c.env.REALTIME),
      guest,
      accounts
    });
  });
  app.use("/api/accounts/*", async (c, next) => {
    const origin = appOrigin(c.req.raw, c.env);
    if (!origin || !isSameOriginRequest3(c.req.raw, origin))
      return c.json({ error: "Cross-origin request refused." }, 403);
    if (!allowRequest(`account:${clientKey(c.req.raw, hostPlatform(c.env))}`, 30, 60000)) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
    await next();
  });
  app.post("/api/accounts/switch", async (c) => {
    const origin = appOrigin(c.req.raw, c.env);
    const secret = c.env.SESSION_SECRET;
    if (!origin || !secret)
      return c.json({ error: "Account switching is not available here." }, 503);
    const form = await c.req.parseBody().catch(() => null);
    const sub = form && typeof form.sub === "string" ? form.sub : "";
    const accounts = await readAccounts(c.req.raw, c.env);
    const account = accounts.find((entry) => entry.sub === sub);
    if (!account)
      return c.json({ error: "That account is no longer remembered." }, 400);
    const secure = origin.startsWith("https:");
    const next = rememberAccount(accounts, account);
    c.header("Set-Cookie", await issueSession(secret, account, secure), {
      append: true
    });
    if (!sameAccounts(next, accounts))
      c.header("Set-Cookie", await accountsCookie(next, secret, secure), {
        append: true
      });
    return c.redirect(new URL("/", origin).toString(), 303);
  });
  app.post("/api/accounts/forget", async (c) => {
    const origin = appOrigin(c.req.raw, c.env);
    const secret = c.env.SESSION_SECRET;
    if (!origin || !secret)
      return c.json({ error: "Account switching is not available here." }, 503);
    const form = await c.req.parseBody().catch(() => null);
    const sub = form && typeof form.sub === "string" ? form.sub : "";
    const accounts = await readAccounts(c.req.raw, c.env);
    const next = forgetAccount(accounts, sub);
    if (!sameAccounts(next, accounts))
      c.header("Set-Cookie", await accountsCookie(next, secret, origin.startsWith("https:")), { append: true });
    return c.redirect(new URL("/", origin).toString(), 303);
  });
  registerGoogleRoutes(app, google);
  const resolveGuest = async (request, db, groupId) => {
    const token = readGuestToken(request);
    if (!token)
      return null;
    const invite = await loadInvite(db, token);
    return invite && invite.groupId === groupId ? { sub: `guest:${invite.id}`, role: "viewer" } : null;
  };
  const guard = groupGuard(authenticate, resolveGuest);
  app.use("/api/invites/:token", async (c, next) => {
    if (!allowRequest(`invite:${clientKey(c.req.raw, hostPlatform(c.env))}`, 120, 60000)) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
    await next();
  });
  app.get("/api/invites/:token", async (c) => {
    if (!c.env.DB)
      return c.json({ error: "This app is still being set up. Please try again later." }, 503);
    await ensureSchema(c.env.DB);
    const invite = await loadInvite(c.env.DB, c.req.param("token"));
    if (!invite)
      return c.json({ error: "That invite link is no longer valid." }, 404);
    const roster = await c.env.DB.prepare("SELECT id, name, username, elo FROM players WHERE group_id = ? AND deleted_at IS NULL ORDER BY created_at ASC, id ASC").bind(invite.groupId).all();
    return c.json({
      invite: {
        ...invite,
        players: roster.results.map((row) => ({
          id: row.id,
          name: row.name,
          username: row.username ?? "",
          elo: row.elo
        }))
      }
    });
  });
  app.post("/api/invites/:token/guest", async (c) => {
    if (!c.env.DB)
      return c.json({ error: "This app is still being set up. Please try again later." }, 503);
    await ensureSchema(c.env.DB);
    const invite = await loadInvite(c.env.DB, c.req.param("token"));
    if (!invite)
      return c.json({ error: "That invite link is no longer valid." }, 404);
    c.header("Set-Cookie", guestCookie(c.req.param("token"), new URL(c.req.url).protocol === "https:"));
    c.header("Cache-Control", "no-store");
    return c.json({ guest: { groupId: invite.groupId, name: invite.name } });
  });
  app.use("/api/groups", sessionGuard(authenticate));
  app.use("/api/invites/:token/accept", sessionGuard(authenticate));
  app.use("/api/groups/:groupId", guard);
  app.use("/api/groups/:groupId/*", guard);
  app.use("/api/groups/:groupId/*", async (c, next) => {
    const path = c.req.path;
    const replay = c.req.method === "POST" && path.endsWith("/preview") || c.req.method === "GET" && (path.endsWith("/matches") || path.endsWith("/profile") || path.endsWith("/history"));
    if (replay && !allowRequest(`read:${c.get("user").sub}`, 120, 60000)) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
    await next();
  });
  app.use("/api/groups/:groupId/*", async (c, next) => {
    await next();
    if (!c.env.REALTIME || c.res.headers.has("Idempotency-Replayed"))
      return;
    if (["GET", "HEAD", "OPTIONS"].includes(c.req.method))
      return;
    if (c.res.status < 200 || c.res.status >= 300)
      return;
    const groupId = c.get("groupId");
    if (!groupId || c.req.path.endsWith("/realtime-ticket") || c.req.method === "POST" && c.req.path.endsWith("/preview"))
      return;
    const work = (async () => {
      const row = await c.get("db").prepare("SELECT rev FROM groups WHERE id = ?").bind(groupId).first();
      if (!row)
        return;
      await publishGroupRev(c.env, await realtimeRoom(groupId), row.rev);
    })().catch(() => {});
    try {
      c.executionCtx.waitUntil(work);
    } catch {}
  });
  app.get("/api/me/profile", sessionGuard(authenticate), async (c) => {
    const user = c.get("user");
    if (!allowRequest(`me:${user.sub}`, 120, 60000)) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
    const db = c.get("db");
    const rows = await db.prepare(`SELECT DISTINCT g.id AS group_id, g.name AS group_name, g.visibility,
                p.id AS player_id, p.name, p.username, p.elo, p.tags
         FROM group_player_requests r
         JOIN groups g
           ON g.id = r.group_id AND g.deleted_at IS NULL
          AND g.visibility IN ('public', 'transparent')
         JOIN players p
           ON p.group_id = r.group_id AND p.deleted_at IS NULL
          AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
         JOIN group_player_emails e
           ON e.group_id = p.group_id AND e.player_id = p.id AND e.email = r.email
         WHERE r.requester_sub = ? AND r.status = 'approved'
         ORDER BY g.updated_at DESC, g.name ASC, p.name ASC
         LIMIT 200`).bind(user.sub).all();
    const labels = new Map;
    const players = [];
    for (const row of rows.results) {
      let byId = labels.get(row.group_id);
      if (!byId) {
        byId = new Map((await loadTags(db, row.group_id)).map((tag) => [tag.id, tag.label]));
        labels.set(row.group_id, byId);
      }
      players.push({
        group: {
          id: row.group_id,
          name: row.group_name,
          visibility: row.visibility === "transparent" ? "transparent" : "public"
        },
        player: {
          id: row.player_id,
          name: row.name,
          username: row.username ?? "",
          elo: row.elo,
          tags: parseTags(row.tags, [...byId.keys()]).flatMap((id) => byId.get(id) ?? [])
        }
      });
    }
    return c.json({ players });
  });
  app.use("/api/bookmarks", sessionGuard(authenticate));
  app.use("/api/bookmarks/*", sessionGuard(authenticate));
  app.get("/api/bookmarks", async (c) => c.json({ bookmarks: await loadBookmarks(c.get("db"), c.get("user").sub) }));
  app.post("/api/bookmarks/acknowledge", async (c) => {
    await c.get("db").prepare(`UPDATE group_bookmarks SET noticed_at = ?
         WHERE user_sub = ? AND lost_at IS NOT NULL AND noticed_at IS NULL`).bind(Date.now(), c.get("user").sub).run();
    return c.json({ ok: true });
  });
  app.put("/api/bookmarks/:groupId", async (c) => {
    const db = c.get("db");
    const user = c.get("user");
    const groupId = c.req.param("groupId");
    const row = await db.prepare(`SELECT g.visibility, g.deleted_at, g.owner_sub,
                m.user_sub AS member_sub
         FROM groups g
         LEFT JOIN group_members m
           ON m.group_id = g.id AND m.user_sub = ?
         WHERE g.id = ?`).bind(user.sub, groupId).first();
    const live = Boolean(row && row.deleted_at === null);
    const listed = row !== null && (row.visibility === "public" || row.visibility === "transparent");
    const member = Boolean(row && (row.owner_sub === user.sub || row.member_sub));
    if (!live || !member && !listed)
      return c.json({ error: "Group not found." }, 404);
    const existing = await db.prepare("SELECT group_id FROM group_bookmarks WHERE user_sub = ? AND group_id = ?").bind(user.sub, groupId).first();
    if (existing)
      return c.json({ bookmarked: true });
    const total = await db.prepare("SELECT COUNT(*) AS total FROM group_bookmarks WHERE user_sub = ?").bind(user.sub).first();
    if ((total?.total ?? 0) >= MAX_BOOKMARKS)
      return c.json({ error: `You can bookmark up to ${MAX_BOOKMARKS} groups.` }, 400);
    await db.prepare(`INSERT INTO group_bookmarks (user_sub, group_id, created_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_sub, group_id) DO NOTHING`).bind(user.sub, groupId, Date.now()).run();
    return c.json({ bookmarked: true }, 201);
  });
  app.delete("/api/bookmarks/:groupId", async (c) => {
    await c.get("db").prepare("DELETE FROM group_bookmarks WHERE user_sub = ? AND group_id = ?").bind(c.get("user").sub, c.req.param("groupId")).run();
    return c.json({ bookmarked: false });
  });
  app.get("/api/groups", async (c) => {
    const db = c.get("db");
    const user = c.get("user");
    await ensureGroupForUser(db, {
      sub: user.sub,
      name: user.name,
      email: user.email
    });
    if (user.name)
      await db.prepare("UPDATE group_members SET display_name = ?, updated_at = ? WHERE user_sub = ? AND display_name <> ?").bind(cleanText(user.name ?? ""), Date.now(), user.sub, cleanText(user.name ?? "")).run();
    const email = readEmail(user.email);
    if (email)
      await db.batch([
        db.prepare("UPDATE group_members SET email = ?, updated_at = ? WHERE user_sub = ? AND email <> ?").bind(email, Date.now(), user.sub, email),
        db.prepare("UPDATE groups SET owner_email = ? WHERE owner_sub = ? AND owner_email <> ?").bind(email, user.sub, email)
      ]);
    return c.json({ groups: await listGroups(db, user.sub) });
  });
  app.post("/api/groups", async (c) => {
    const body = await c.req.json().catch(() => null);
    const record = body && typeof body === "object" && !Array.isArray(body) ? body : null;
    const name = record ? readGroupName(record.name) : null;
    const visibility = record?.visibility === undefined ? "private" : isGroupVisibility(record.visibility) ? record.visibility : null;
    if (!name)
      return c.json({ error: "Group names are 1 to 40 characters." }, 400);
    if (!visibility)
      return c.json({ error: "Choose who can see this group." }, 400);
    const db = c.get("db");
    const user = c.get("user");
    if (await countOwnedGroups(db, user.sub) >= MAX_GROUPS)
      return c.json({ error: `You can own up to ${MAX_GROUPS} groups.` }, 400);
    return c.json({
      group: await createGroup(db, { sub: user.sub, name: user.name, email: user.email }, name, visibility)
    }, 201);
  });
  app.get("/api/groups/:groupId", async (c) => {
    const visitor = c.get("visitor") || c.get("guest");
    const detail = await loadGroupDetail(c.get("db"), c.get("groupId"), c.get("user").sub, appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin, visitor ? "viewer" : undefined, visitor);
    return detail ? c.json({ group: detail }) : c.json({ error: "Group not found." }, 404);
  });
  app.patch("/api/groups/:groupId", groupWrite, async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Nothing to update." }, 400);
    const patch = body;
    const visibilityKeys = [
      "visibility",
      "allowCreateRequests",
      "allowRepresentRequests"
    ];
    if (Object.keys(patch).some((key) => key !== "name" && key !== "kFactor" && !visibilityKeys.includes(key)) || Object.keys(patch).length === 0)
      return c.json({ error: "Nothing to update." }, 400);
    if (visibilityKeys.some((key) => key in patch) && c.get("role") !== "owner")
      return c.json({ error: "Only the group owner can change who can see it." }, 403);
    const sets = [];
    const values = [];
    const updates = {};
    if ("name" in patch) {
      const name = readGroupName(patch.name);
      if (!name)
        return c.json({ error: "Group names are 1 to 40 characters." }, 400);
      sets.push("name = ?");
      values.push(name);
      updates.name = name;
    }
    if ("kFactor" in patch) {
      if (!isKFactor(patch.kFactor))
        return c.json({ error: "K must be a whole number from 8 to 64." }, 400);
      sets.push("k_factor = ?");
      values.push(patch.kFactor);
      updates.kFactor = patch.kFactor;
    }
    if ("visibility" in patch) {
      if (!isGroupVisibility(patch.visibility))
        return c.json({ error: "Choose public, open to view or private." }, 400);
      sets.push("visibility = ?");
      values.push(patch.visibility);
      updates.visibility = patch.visibility;
    }
    for (const key of ["allowCreateRequests", "allowRepresentRequests"]) {
      if (!(key in patch))
        continue;
      if (typeof patch[key] !== "boolean")
        return c.json({ error: "That setting is on or off." }, 400);
      sets.push(key === "allowCreateRequests" ? "allow_create_requests = ?" : "allow_represent_requests = ?");
      values.push(patch[key] ? 1 : 0);
      updates[key] = patch[key];
    }
    const db = c.get("db");
    const groupId = c.get("groupId");
    const detail = await loadGroupDetail(db, groupId, c.get("user").sub);
    if (!detail)
      return c.json({ error: "Group not found." }, 404);
    const changes = c.get("changes");
    if (updates.kFactor !== undefined && updates.kFactor !== detail.kFactor)
      changes.push(pinLegacyK(db, groupId, detail.kFactor));
    changes.push(db.prepare(`UPDATE groups SET ${sets.join(", ")} WHERE id = ?`).bind(...values, groupId));
    return c.json({ group: {
      ...detail,
      ...updates,
      rev: detail.rev + 1,
      updatedAt: c.get("writeAt")
    } });
  });
  app.delete("/api/groups/:groupId", async (c) => {
    const now = Date.now();
    await c.get("db").prepare("UPDATE groups SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL").bind(now, now, c.get("groupId")).run();
    return c.json({ ok: true });
  });
  app.get("/api/groups/:groupId/rev", async (c) => {
    const row = await c.get("db").prepare("SELECT rev FROM groups WHERE id = ? AND deleted_at IS NULL").bind(c.get("groupId")).first();
    return row ? c.json({ rev: row.rev }) : c.json({ error: "Group not found." }, 404);
  });
  app.post("/api/groups/:groupId/realtime-ticket", async (c) => {
    if (c.get("guest") || c.get("visitor"))
      return c.json({ error: "Join this group to see who is online." }, 403);
    if (!c.env.REALTIME)
      return c.json({ error: "Live presence is not available here." }, 503);
    const origin = appOrigin(c.req.raw, c.env);
    if (!origin)
      return c.json({ error: "Live presence is not available here." }, 503);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const user = c.get("user");
    const row = await db.prepare(`SELECT CASE WHEN g.owner_sub = ? THEN g.owner_name ELSE m.display_name END AS name
         FROM groups g
         LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
         WHERE g.id = ? AND g.deleted_at IS NULL`).bind(user.sub, user.sub, groupId).first();
    try {
      const ticket = await mintRealtimeTicket(c.env, {
        room: await realtimeRoom(groupId),
        userId: user.sub,
        origin
      });
      c.header("Cache-Control", "private, no-store");
      return c.json({
        ...ticket,
        name: (cleanText(row?.name ?? "") || "Member").slice(0, 80)
      });
    } catch {
      return c.json({ error: "Live presence is unavailable right now." }, 503);
    }
  });
  app.post("/api/groups/:groupId/tags", groupWrite, async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "A tag needs a label." }, 400);
    const record = body;
    if (Object.keys(record).some((key) => key !== "label" && key !== "short"))
      return c.json({ error: "A tag needs a label." }, 400);
    const label = readTagLabel(record.label);
    const short = readTagShort(record.short);
    if (!label || short === null)
      return c.json({ error: "Labels are 1 to 24 characters, short forms up to 3." }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const tags = await loadTags(db, groupId);
    if (tags.length >= MAX_TAGS)
      return c.json({ error: `A group holds up to ${MAX_TAGS} tags.` }, 400);
    const id = crypto.randomUUID();
    const sort = tags.length;
    const now = Date.now();
    c.get("changes").push(db.prepare("INSERT INTO group_tags (group_id, id, label, short, sort, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(groupId, id, label, short, sort, now, now));
    return c.json({ tag: { id, label, short, sort } }, 201);
  });
  app.patch("/api/groups/:groupId/tags/:tagId", groupWrite, async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Nothing to update." }, 400);
    const patch = body;
    if (Object.keys(patch).some((key) => key !== "label" && key !== "short" && key !== "sort") || Object.keys(patch).length === 0)
      return c.json({ error: "Nothing to update." }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const tagId = c.req.param("tagId");
    const current = await db.prepare("SELECT id FROM group_tags WHERE group_id = ? AND id = ?").bind(groupId, tagId).first();
    if (!current)
      return c.json({ error: "Tag not found." }, 404);
    const sets = [];
    const values = [];
    if ("label" in patch) {
      const label = readTagLabel(patch.label);
      if (!label)
        return c.json({ error: "Labels are 1 to 24 characters." }, 400);
      sets.push("label = ?");
      values.push(label);
    }
    if ("short" in patch) {
      const short = readTagShort(patch.short);
      if (short === null)
        return c.json({ error: "Short forms are up to 3 characters." }, 400);
      sets.push("short = ?");
      values.push(short);
    }
    if ("sort" in patch) {
      if (typeof patch.sort !== "number" || !Number.isInteger(patch.sort) || patch.sort < 0 || patch.sort > MAX_TAGS)
        return c.json({ error: "That order is not valid." }, 400);
      sets.push("sort = ?");
      values.push(patch.sort);
    }
    sets.push("updated_at = ?");
    values.push(Date.now(), groupId, tagId);
    c.get("changes").push(db.prepare(`UPDATE group_tags SET ${sets.join(", ")} WHERE group_id = ? AND id = ?`).bind(...values));
    return c.json({ ok: true });
  });
  app.delete("/api/groups/:groupId/tags/:tagId", groupWrite, async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const tagId = c.req.param("tagId");
    const current = await db.prepare("SELECT id FROM group_tags WHERE group_id = ? AND id = ?").bind(groupId, tagId).first();
    if (!current)
      return c.json({ error: "Tag not found." }, 404);
    const tags = await loadTags(db, groupId);
    const remaining = tags.filter((tag) => tag.id !== tagId).map((tag) => tag.id);
    const players = await db.prepare("SELECT id, tags FROM players WHERE group_id = ?").bind(groupId).all();
    const statements = [];
    for (const player of players.results) {
      let parsed;
      try {
        parsed = JSON.parse(player.tags);
      } catch {
        continue;
      }
      if (!Array.isArray(parsed) || !parsed.includes(tagId))
        continue;
      statements.push(db.prepare("UPDATE players SET tags = ?, updated_at = ? WHERE id = ? AND group_id = ?").bind(JSON.stringify(normalizeTags(parsed, remaining)), Date.now(), player.id, groupId));
    }
    statements.push(db.prepare("DELETE FROM group_tags WHERE group_id = ? AND id = ?").bind(groupId, tagId));
    c.get("changes").push(...statements);
    return c.json({ ok: true, tags: remaining });
  });
  app.post("/api/groups/:groupId/invites", async (c) => {
    const body = await c.req.json().catch(() => null);
    const role = body && typeof body === "object" && !Array.isArray(body) ? readRole(body.role) : null;
    if (!role)
      return c.json({ error: "Pick editor or viewer for the invite." }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const token = newInviteToken();
    const id = crypto.randomUUID();
    const now = Date.now();
    await db.prepare("INSERT INTO group_invites (id, group_id, role, token_hash, token, created_by_sub, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, groupId, role, await hashInviteToken(token), token, c.get("user").sub, now).run();
    const origin = appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin;
    return c.json({ invite: { id, role, createdAt: now, url: `${origin}/join/${token}` } }, 201);
  });
  app.get("/api/groups/:groupId/invites", async (c) => {
    const rows = await c.get("db").prepare("SELECT id, role, created_at, token FROM group_invites WHERE group_id = ? AND revoked_at IS NULL ORDER BY created_at DESC").bind(c.get("groupId")).all();
    const origin = c.get("role") === "owner" ? appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin : null;
    return c.json({
      invites: rows.results.map((row) => ({
        id: row.id,
        role: row.role === "editor" ? "editor" : "viewer",
        createdAt: row.created_at,
        ...origin && row.token ? { url: `${origin}/join/${row.token}` } : {}
      }))
    });
  });
  app.delete("/api/groups/:groupId/invites/:inviteId", async (c) => {
    const row = await c.get("db").prepare("UPDATE group_invites SET revoked_at = ? WHERE id = ? AND group_id = ? AND revoked_at IS NULL RETURNING id").bind(Date.now(), c.req.param("inviteId"), c.get("groupId")).first();
    return row ? c.json({ ok: true }) : c.json({ error: "Invite not found." }, 404);
  });
  app.get("/api/groups/:groupId/members", async (c) => {
    if (c.get("visitor"))
      return c.json({ error: "Only members can see who belongs to this group." }, 403);
    const detail = await loadGroupDetail(c.get("db"), c.get("groupId"), c.get("user").sub, appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin);
    return detail ? c.json({ members: detail.members }) : c.json({ error: "Group not found." }, 404);
  });
  app.patch("/api/groups/:groupId/members/:userId", async (c) => {
    const body = await c.req.json().catch(() => null);
    const role = body && typeof body === "object" && !Array.isArray(body) ? readRole(body.role) : null;
    if (!role)
      return c.json({ error: "Pick editor or viewer." }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const userId = c.req.param("userId");
    const owner = await db.prepare("SELECT owner_sub FROM groups WHERE id = ?").bind(groupId).first();
    if (owner?.owner_sub === userId)
      return c.json({ error: "The owner keeps their role." }, 400);
    const changed = await db.prepare("UPDATE group_members SET role = ?, updated_at = ? WHERE group_id = ? AND user_sub = ? RETURNING user_sub").bind(role, Date.now(), groupId, userId).first();
    if (!changed)
      return c.json({ error: "Member not found." }, 404);
    await bumpRev(db, groupId).run();
    return c.json({ ok: true });
  });
  app.delete("/api/groups/:groupId/members/:userId", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const userId = c.req.param("userId");
    const owner = await db.prepare("SELECT owner_sub FROM groups WHERE id = ?").bind(groupId).first();
    if (owner?.owner_sub === userId)
      return c.json({ error: "The owner cannot be removed." }, 400);
    const removed = await db.prepare("DELETE FROM group_members WHERE group_id = ? AND user_sub = ? RETURNING user_sub").bind(groupId, userId).first();
    if (!removed)
      return c.json({ error: "Member not found." }, 404);
    await bumpRev(db, groupId).run();
    return c.json({ ok: true });
  });
  app.put("/api/groups/:groupId/player-assignments/:userId", async (c) => {
    if (c.get("role") === "viewer")
      return c.json({ error: "Only an editor can connect a member to a player." }, 403);
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Choose a player." }, 400);
    const record = body;
    if (Object.keys(record).some((key) => key !== "playerId"))
      return c.json({ error: "Choose a player." }, 400);
    const raw = record.playerId;
    const playerId = raw === null || raw === "" ? null : typeof raw === "string" ? raw : undefined;
    if (playerId === undefined)
      return c.json({ error: "Choose a player." }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const user = c.get("user");
    const userId = c.req.param("userId");
    const target = await db.prepare(`SELECT g.owner_sub, g.owner_name, g.owner_email,
                m.role AS member_role, m.display_name, m.email AS member_email
         FROM groups g
         LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
         WHERE g.id = ? AND g.deleted_at IS NULL`).bind(userId, groupId).first();
    if (!target)
      return c.json({ error: "Group not found." }, 404);
    const isOwner = target.owner_sub === userId;
    if (!isOwner && !target.member_role)
      return c.json({ error: "That person is not in this group." }, 404);
    if (userId === user.sub && c.get("role") !== "owner")
      return c.json({ error: "Ask the group owner to connect you to a player." }, 403);
    let player = null;
    if (playerId) {
      player = await db.prepare("SELECT id, name FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(playerId, groupId).first();
      if (!player)
        return c.json({ error: "That player is no longer on this roster." }, 404);
    }
    const now = Date.now();
    const held = await db.prepare(`SELECT DISTINCT p.id AS player_id, r.email
         FROM group_player_requests r
         JOIN players p
           ON p.group_id = r.group_id AND p.deleted_at IS NULL
          AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
         WHERE r.group_id = ? AND r.requester_sub = ? AND r.status = 'approved'`).bind(groupId, userId).all();
    const statements = [
      db.prepare("DELETE FROM group_player_requests WHERE group_id = ? AND requester_sub = ? AND status = 'approved'").bind(groupId, userId)
    ];
    for (const link of held.results)
      statements.push(db.prepare(`DELETE FROM group_player_emails
             WHERE group_id = ? AND player_id = ? AND email = ?
               AND NOT EXISTS (
                 SELECT 1 FROM group_player_requests r
                 JOIN players p
                   ON p.group_id = r.group_id
                  AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
                 WHERE r.group_id = ? AND r.status = 'approved'
                   AND r.email = ? AND p.id = ?
               )`).bind(groupId, link.player_id, link.email, groupId, link.email, link.player_id));
    if (player) {
      const email = readEmail(isOwner ? target.owner_email : target.member_email);
      if (!email)
        return c.json({
          error: "That account has no email on record yet, so no player can be connected to it."
        }, 400);
      statements.push(linkEmailStatement(db, groupId, player.id, email, user.sub, now), db.prepare(`INSERT INTO group_player_requests (id, group_id, requester_sub, requester_name, email, kind, player_id, name, username, note, invite_id, status, decided_by_sub, decided_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'link', ?, NULL, NULL, '', NULL, 'approved', ?, ?, ?, ?)`).bind(crypto.randomUUID(), groupId, userId, cleanText((isOwner ? target.owner_name : target.display_name) ?? "") || "Member", email, player.id, user.sub, now, now, now));
    }
    statements.push(bumpRev(db, groupId, now));
    await db.batch(statements);
    return c.json({ ok: true, player });
  });
  app.post("/api/invites/:token/accept", async (c) => {
    const db = c.get("db");
    const user = c.get("user");
    const invite = await loadInvite(db, c.req.param("token"));
    if (!invite)
      return c.json({ error: "That invite link is no longer valid." }, 404);
    const body = await c.req.json().catch(() => null);
    let draft = null;
    if (body !== null) {
      if (typeof body !== "object" || Array.isArray(body))
        return c.json({ error: "Choose a player to connect." }, 400);
      const record = body;
      if (record.claim !== undefined) {
        const parsed = readClaimDraft(record, user);
        if (!parsed.draft)
          return c.json({ error: parsed.error }, 400);
        draft = parsed.draft;
      } else if ("note" in record || "email" in record) {
        return c.json({ error: "Choose a player to connect." }, 400);
      }
    }
    const now = Date.now();
    const statements = [];
    const owner = await db.prepare("SELECT owner_sub FROM groups WHERE id = ?").bind(invite.groupId).first();
    if (owner?.owner_sub !== user.sub) {
      const members = await db.prepare("SELECT COUNT(*) AS total FROM group_members WHERE group_id = ?").bind(invite.groupId).first();
      if ((members?.total ?? 0) + 1 >= MAX_MEMBERS)
        return c.json({ error: "That group is full." }, 400);
      statements.push(db.prepare(`INSERT INTO group_members (group_id, user_sub, role, display_name, email, invite_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(group_id, user_sub) DO NOTHING`).bind(invite.groupId, user.sub, invite.role, cleanText(user.name ?? ""), readEmail(user.email) ?? "", invite.id, now, now));
    }
    let requestId = null;
    if (draft) {
      const filed = await filePlayerRequest(db, invite.groupId, user, draft, now, invite.id);
      if (!filed.ok)
        return c.json({ error: filed.error }, filed.status);
      if (filed.request) {
        requestId = filed.request.id;
        statements.push(filed.request.statement);
      }
    }
    statements.push(bumpRev(db, invite.groupId, now));
    await db.batch(statements);
    return c.json({
      group: { id: invite.groupId, name: invite.name, role: invite.role },
      request: requestId ? { id: requestId } : null
    });
  });
  app.post("/api/groups/:groupId/join", async (c) => {
    if (c.get("anonymous"))
      return c.json({ error: "Sign in to join a group." }, 401);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const user = c.get("user");
    if (!c.get("visitor")) {
      const detail = await loadGroupDetail(db, groupId, user.sub);
      return c.json({ group: detail, role: c.get("role"), joined: false });
    }
    const access = c.get("access");
    if (access.visibility !== "public")
      return c.json({ error: "This group is open to view, not to join." }, 403);
    const body = await c.req.json().catch(() => null);
    const record = body && typeof body === "object" && !Array.isArray(body) ? body : null;
    if (!record)
      return c.json({ error: "Nothing to join with." }, 400);
    if (Object.keys(record).some((key) => !["player", "claim", "note", "email"].includes(key)) || record.player !== undefined && record.claim !== undefined)
      return c.json({ error: "Choose one way to join." }, 400);
    let draft = null;
    if (record.player !== undefined) {
      const allowed = (await loadTags(db, groupId)).map((tag) => tag.id);
      const entry = record.player;
      if (!entry || typeof entry !== "object" || Array.isArray(entry))
        return c.json({ error: "That player could not be read." }, 400);
      const player = entry;
      if (Object.keys(player).some((key) => key !== "name" && key !== "username" && key !== "tags"))
        return c.json({ error: "That player could not be read." }, 400);
      const name = readName(player.name);
      const username = readUsername(player.username);
      const tags = readTags(player.tags, allowed);
      if (!name || !username || !tags)
        return c.json({
          error: "Your player needs a display name, a username and known tags."
        }, 400);
      draft = { name, username, skill: 5, tags };
    }
    let claim = null;
    if (record.claim !== undefined) {
      const parsed = readClaimDraft({ claim: record.claim, note: record.note, email: record.email }, user);
      if (!parsed.draft)
        return c.json({ error: parsed.error }, 400);
      claim = parsed.draft;
    }
    const members = await db.prepare("SELECT COUNT(*) AS total FROM group_members WHERE group_id = ?").bind(groupId).first();
    if ((members?.total ?? 0) + 1 >= MAX_MEMBERS)
      return c.json({ error: "That group is full." }, 400);
    if (draft) {
      const roster = await db.prepare("SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL").bind(groupId).first();
      if ((roster?.total ?? 0) + 1 > ROSTER_LIMIT)
        return c.json({ error: "A roster holds up to 200 players." }, 400);
    }
    const now = Date.now();
    const statements = [
      viewerMemberStatement(db, groupId, user, now)
    ];
    let player = null;
    let requestId = null;
    if (draft) {
      const accountEmail = typeof user.email === "string" && user.email.trim() ? user.email : null;
      const supplied = typeof record.email === "string" ? record.email.trim() : "";
      const email = readEmail(accountEmail ?? record.email);
      if (!email)
        return c.json({
          error: accountEmail ? "Your account email cannot be used for this join." : supplied ? "That does not look like an email address." : "Enter the email to connect your player."
        }, 400);
      const average = await db.prepare("SELECT AVG(elo) AS average FROM players WHERE group_id = ? AND deleted_at IS NULL").bind(groupId).first();
      const seed = average?.average == null ? 500 : Math.round(average.average);
      const built = playerStatements(db, groupId, user.sub, [draft], now, () => seed);
      player = built.players[0];
      statements.push(...built.statements);
      statements.push(linkEmailStatement(db, groupId, player.id, email, user.sub, now), db.prepare(`INSERT INTO group_player_requests (id, group_id, requester_sub, requester_name, email, kind, player_id, name, username, note, invite_id, status, decided_by_sub, decided_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'create', NULL, ?, ?, '', NULL, 'approved', ?, ?, ?, ?)`).bind(crypto.randomUUID(), groupId, user.sub, cleanText(user.name ?? ""), email, player.name, player.username ?? "", user.sub, now, now, now));
    } else if (claim) {
      const filed = await filePlayerRequest(db, groupId, user, claim, now, null);
      if (!filed.ok)
        return c.json({ error: filed.error }, filed.status);
      if (filed.request) {
        requestId = filed.request.id;
        statements.push(filed.request.statement);
      }
    }
    statements.push(bumpRev(db, groupId, now));
    await db.batch(statements);
    const detail = await loadGroupDetail(db, groupId, user.sub);
    return c.json({
      group: detail,
      role: "viewer",
      joined: true,
      player,
      request: requestId ? { id: requestId } : null
    }, 201);
  });
  app.get("/api/groups/:groupId/player-requests", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const user = c.get("user");
    const editor = c.get("role") !== "viewer";
    const [rows, mine] = await Promise.all([
      db.prepare(`SELECT r.id, r.requester_sub, r.requester_name, r.email, r.kind,
                  r.player_id, r.name, r.username, r.note, r.created_at,
                  p.name AS player_name,
                  i.id AS invite_id, i.role AS invite_role,
                  i.created_at AS invite_created_at, i.token AS invite_token,
                  i.revoked_at AS invite_revoked_at
           FROM group_player_requests r
           LEFT JOIN players p ON p.id = r.player_id AND p.group_id = r.group_id
           LEFT JOIN group_invites i ON i.id = r.invite_id
           WHERE r.group_id = ? AND r.status = 'pending'${editor ? "" : " AND r.requester_sub = ?"}
           ORDER BY r.created_at ASC, r.id ASC`).bind(...editor ? [groupId] : [groupId, user.sub]).all(),
      db.prepare(`SELECT DISTINCT p.id AS player_id
           FROM group_player_requests r
           JOIN players p
             ON p.group_id = r.group_id
            AND p.deleted_at IS NULL
            AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
           JOIN group_player_emails e
             ON e.group_id = p.group_id AND e.player_id = p.id AND e.email = r.email
           WHERE r.group_id = ? AND r.requester_sub = ? AND r.status = 'approved'`).bind(groupId, user.sub).all()
    ]);
    const origin = appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin;
    return c.json({
      requests: rows.results.map((row) => mapRequest(row, user.sub, c.get("role") === "owner" ? origin : undefined)),
      connected: mine.results.length > 0,
      playerIds: mine.results.map((row) => row.player_id)
    });
  });
  app.post("/api/groups/:groupId/player-requests", async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Choose a player to connect." }, 400);
    const parsed = readClaimDraft(body, c.get("user"));
    if (!parsed.draft)
      return c.json({ error: parsed.error }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const visitor = c.get("visitor");
    if (visitor) {
      const access = c.get("access");
      if (access.visibility !== "transparent")
        return c.json({ error: "Join this group to ask for a player." }, 403);
      const allowed = parsed.draft.claim.kind === "create" ? access.allowCreateRequests : access.allowRepresentRequests;
      if (!allowed)
        return c.json({ error: "This group is not accepting player requests." }, 403);
    }
    const now = Date.now();
    const filed = await filePlayerRequest(db, groupId, c.get("user"), parsed.draft, now, null);
    if (!filed.ok)
      return c.json({ error: filed.error }, filed.status);
    const membership = visitor ? viewerMemberStatement(db, groupId, c.get("user"), now) : null;
    if (!filed.request) {
      if (!membership)
        return c.json({ request: null });
      await db.batch([membership, bumpRev(db, groupId, now)]);
      return c.json({ request: null, role: "viewer" }, 201);
    }
    await db.batch([
      ...membership ? [membership] : [],
      filed.request.statement,
      bumpRev(db, groupId, now)
    ]);
    return c.json({ request: { id: filed.request.id }, role: visitor ? "viewer" : c.get("role") }, 201);
  });
  app.post("/api/groups/:groupId/player-requests/:requestId/approve", async (c) => {
    if (c.get("role") === "viewer")
      return c.json({ error: "Only an editor can review player requests." }, 403);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("requestId");
    const row = await db.prepare("SELECT id, requester_sub, requester_name, email, kind, player_id, name, username, note, created_at FROM group_player_requests WHERE id = ? AND group_id = ? AND status = 'pending'").bind(id, groupId).first();
    if (!row)
      return c.json({ error: "Request not found." }, 404);
    const now = Date.now();
    if (row.requester_sub === c.get("user").sub && c.get("role") !== "owner")
      return c.json({ error: "Ask the group owner to approve your own claim." }, 403);
    const claimed = await db.prepare(`UPDATE group_player_requests SET status = 'approved', decided_by_sub = ?, decided_at = ?, updated_at = ?
         WHERE id = ? AND group_id = ? AND status = 'pending' RETURNING id`).bind(c.get("user").sub, now, now, id, groupId).first();
    if (!claimed)
      return c.json({ error: "That request was already handled." }, 409);
    const applied = await applyPlayerRequest(db, groupId, row, now);
    if (!applied.ok) {
      await db.prepare("UPDATE group_player_requests SET status = 'pending', decided_by_sub = NULL, decided_at = NULL, updated_at = ? WHERE id = ? AND group_id = ?").bind(Date.now(), id, groupId).run();
      return c.json({ error: applied.error }, applied.status);
    }
    await db.batch([
      viewerMemberStatement(db, groupId, { sub: row.requester_sub, name: row.requester_name, email: row.email }, now),
      ...applied.statements,
      bumpRev(db, groupId, now)
    ]);
    return c.json({ ok: true, playerId: applied.playerId });
  });
  app.delete("/api/groups/:groupId/player-requests/:requestId", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("requestId");
    const row = await db.prepare("SELECT requester_sub, status FROM group_player_requests WHERE id = ? AND group_id = ?").bind(id, groupId).first();
    if (!row)
      return c.json({ error: "Request not found." }, 404);
    if (c.get("role") === "viewer" && row.requester_sub !== c.get("user").sub)
      return c.json({ error: "Only an editor can review player requests." }, 403);
    if (row.status !== "pending")
      return c.json({ error: "That request was already handled." }, 409);
    await db.batch([
      db.prepare("DELETE FROM group_player_requests WHERE id = ? AND group_id = ? AND status = 'pending'").bind(id, groupId),
      bumpRev(db, groupId)
    ]);
    return c.json({ ok: true });
  });
  app.post("/api/groups/:groupId/players/:playerId/emails", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const playerId = c.req.param("playerId");
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Enter an email address." }, 400);
    const record = body;
    if (Object.keys(record).some((key) => key !== "email"))
      return c.json({ error: "Enter an email address." }, 400);
    const email = readEmail(record.email);
    if (!email)
      return c.json({ error: "That does not look like an email address." }, 400);
    const player = await db.prepare("SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(playerId, groupId).first();
    if (!player)
      return c.json({ error: "Player not found." }, 404);
    const emails = await loadPlayerEmailList(db, groupId, playerId);
    if (emails.includes(email))
      return c.json({ ok: true, emails });
    if (emails.length >= MAX_EMAILS_PER_PLAYER)
      return c.json({ error: `A player holds up to ${MAX_EMAILS_PER_PLAYER} emails.` }, 400);
    const now = Date.now();
    await db.batch([
      linkEmailStatement(db, groupId, playerId, email, c.get("user").sub, now),
      bumpRev(db, groupId, now)
    ]);
    return c.json({ ok: true, emails: await loadPlayerEmailList(db, groupId, playerId) }, 201);
  });
  app.delete("/api/groups/:groupId/players/:playerId/emails/:email", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const playerId = c.req.param("playerId");
    const email = readEmail(c.req.param("email"));
    if (!email)
      return c.json({ error: "That email is not connected." }, 404);
    const player = await db.prepare("SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(playerId, groupId).first();
    if (!player)
      return c.json({ error: "Player not found." }, 404);
    const removed = await db.prepare("DELETE FROM group_player_emails WHERE group_id = ? AND player_id = ? AND email = ? RETURNING email").bind(groupId, playerId, email).first();
    if (!removed)
      return c.json({ error: "That email is not connected." }, 404);
    await bumpRev(db, groupId).run();
    return c.json({
      ok: true,
      emails: await loadPlayerEmailList(db, groupId, playerId)
    });
  });
  app.get("/api/groups/:groupId/players", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const tags = (await loadTags(db, groupId)).map((tag) => tag.id);
    return c.json({
      players: await loadPlayers(db, groupId, tags, c.get("role") !== "viewer")
    });
  });
  app.get("/api/groups/:groupId/players/archived", async (c) => {
    if (c.get("role") === "viewer")
      return c.json({ error: "Only editors can browse removed players." }, 403);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const before = c.req.query("before");
    const cursor = before && await db.prepare("SELECT deleted_at FROM players WHERE group_id = ? AND id = ? AND deleted_at IS NOT NULL").bind(groupId, before).first();
    if (before && !cursor)
      return c.json({ error: "The archive changed. Refresh the group." }, 409);
    const size = 40;
    const page = await db.prepare(`SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at, deleted_at
       FROM players WHERE group_id = ? AND deleted_at IS NOT NULL
       ${cursor ? "AND (deleted_at < ? OR (deleted_at = ? AND id < ?))" : ""}
       ORDER BY deleted_at DESC, id DESC LIMIT ?`).bind(groupId, ...cursor ? [cursor.deleted_at, cursor.deleted_at, before] : [], size + 1).all();
    const total = await db.prepare("SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NOT NULL").bind(groupId).first();
    const tags = await loadTags(db, groupId);
    const allowed = tags.map((tag) => tag.id);
    const items = page.results.slice(0, size).map((row) => {
      const player = mapPlayer(row, allowed);
      return {
        id: player.id,
        name: player.name,
        username: player.username,
        elo: player.elo,
        archivedAt: row.deleted_at,
        tags: tags.filter((tag) => player.tags.includes(tag.id)).map((tag) => tag.label)
      };
    });
    return c.json({
      items,
      total: total?.total ?? 0,
      next: page.results.length > size ? items[size - 1].id : null
    });
  });
  app.post("/api/groups/:groupId/players/:playerId/restore", groupWrite, async (c) => {
    if (!c.req.header("X-Group-Revision"))
      return c.json({ error: "Refresh the group before restoring a player." }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("playerId");
    const archived = await db.prepare(`SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at
       FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NOT NULL`).bind(id, groupId).first();
    if (!archived)
      return c.json({ error: "Player is no longer in this archive." }, 404);
    const active = await db.prepare("SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL").bind(groupId).first();
    if ((active?.total ?? 0) >= ROSTER_LIMIT)
      return c.json({ error: "A roster holds up to 200 players." }, 400);
    const allowed = (await loadTags(db, groupId)).map((tag) => tag.id);
    const player = mapPlayer({ ...archived, updated_at: c.get("writeAt") }, allowed);
    c.get("changes").push(db.prepare("DELETE FROM group_player_emails WHERE group_id = ? AND player_id = ?").bind(groupId, id), db.prepare(`UPDATE players SET deleted_at = NULL, updated_at = ?, tags = ?
                  WHERE group_id = ? AND id = ? AND deleted_at IS NOT NULL`).bind(player.updatedAt, JSON.stringify(player.tags), groupId, id));
    return c.json({ player });
  });
  app.post("/api/groups/:groupId/players", groupWrite, async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const allowed = (await loadTags(db, groupId)).map((tag) => tag.id);
    const body = await c.req.json().catch(() => null);
    const drafts = readDrafts(body, allowed);
    if (!drafts)
      return c.json({ error: "Each player needs a name, a skill from 1 to 10 and known tags." }, 400);
    const existing = await db.prepare("SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL").bind(groupId).first();
    if ((existing?.total ?? 0) + drafts.length > ROSTER_LIMIT)
      return c.json({ error: "A roster holds up to 200 players." }, 400);
    const { players, statements } = playerStatements(db, groupId, c.get("user").sub, drafts, Date.now());
    c.get("changes").push(...statements);
    return c.json({ players }, 201);
  });
  app.patch("/api/groups/:groupId/players/:playerId", groupWrite, async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Nothing to update." }, 400);
    const patch = body;
    if (Object.keys(patch).some((key) => !["name", "username", "skill", "elo", "tags"].includes(key)))
      return c.json({
        error: "Nothing to update. Availability is saved on each device, not in the group."
      }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("playerId");
    const current = await db.prepare("SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(id, groupId).first();
    if (!current)
      return c.json({ error: "Player not found." }, 404);
    const allowed = (await loadTags(db, groupId)).map((tag) => tag.id);
    const updated = { ...current, updated_at: Date.now() };
    const sets = [];
    const values = [];
    let targetElo = null;
    let reason = "Manual rating";
    if ("name" in patch) {
      const name = readName(patch.name);
      if (!name)
        return c.json({ error: "Names are 1 to 40 characters." }, 400);
      sets.push("name = ?");
      updated.name = name;
      values.push(name);
    }
    if ("username" in patch) {
      const username = readUsername(patch.username);
      if (username === null)
        return c.json({ error: "Usernames are up to 32 characters." }, 400);
      sets.push("username = ?");
      updated.username = username;
      values.push(username);
    }
    if ("skill" in patch && "elo" in patch)
      return c.json({ error: "Set either the 1-10 rating or elo, not both." }, 400);
    if ("skill" in patch) {
      const skill = readSkill(patch.skill);
      if (skill === null)
        return c.json({ error: "Skills are whole numbers from 1 to 10." }, 400);
      targetElo = skill * 100;
      reason = "1-10 rating";
    }
    if ("elo" in patch) {
      const elo = readElo(patch.elo);
      if (elo === null)
        return c.json({ error: "Elo is a whole number from 100 to 1000." }, 400);
      targetElo = elo;
      reason = "Advanced elo edit";
    }
    let logAdjustment = false;
    if (targetElo !== null) {
      sets.push("elo = ?", "skill = ?");
      updated.elo = targetElo;
      updated.skill = skillFromElo(targetElo);
      values.push(targetElo, updated.skill);
      const history = await db.prepare("SELECT COUNT(*) AS total FROM rating_results WHERE group_id = ? AND player_id = ?").bind(groupId, id).first();
      logAdjustment = (history?.total ?? 0) > 0;
      if (!logAdjustment) {
        sets.push("base_elo = ?");
        values.push(targetElo);
      }
    }
    if ("tags" in patch) {
      const tags = readTags(patch.tags, allowed);
      if (!tags)
        return c.json({ error: "Those tags are not in this group." }, 400);
      sets.push("tags = ?");
      updated.tags = JSON.stringify(tags);
      values.push(updated.tags);
    }
    if (sets.length === 0)
      return c.json({ error: "Nothing to update." }, 400);
    const adjusting = targetElo !== null && logAdjustment && targetElo !== current.elo;
    if (adjusting && !await makeRoom(db, groupId, c.get("changes")))
      return c.json({ error: LOG_FULL_ERROR }, 400);
    sets.push("updated_at = ?");
    values.push(updated.updated_at, id, groupId);
    const changes = c.get("changes");
    changes.push(db.prepare(`UPDATE players SET ${sets.join(", ")} WHERE id = ? AND group_id = ?`).bind(...values));
    if (adjusting) {
      const position = await nextPosition(db, groupId);
      const now = Date.now();
      const eventId = crypto.randomUUID();
      const to = targetElo;
      const event = {
        id: eventId,
        position,
        kind: "adjust",
        createdAt: now,
        updatedAt: now,
        payload: { playerId: id, elo: to, reason }
      };
      changes.push(appendEvent(db, groupId, c.get("user").sub, event));
      const players = await recompute(db, groupId, position, changes, (log) => [...log, event], updated);
      const adjustment = {
        id: eventId,
        kind: "adjust",
        position,
        createdAt: now,
        updatedAt: now,
        playerId: id,
        name: updated.name,
        reason,
        eloBefore: current.elo,
        eloAfter: to,
        delta: to - current.elo
      };
      return c.json({
        player: players.find((entry) => entry.id === id) ?? null,
        adjustment
      });
    }
    return c.json({
      player: mapPlayer(updated, allowed, await loadPlayerEmailList(db, groupId, id))
    });
  });
  app.delete("/api/groups/:groupId/players/:playerId", groupWrite, async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("playerId");
    const player = await db.prepare("SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(id, groupId).first();
    if (!player)
      return c.json({ error: "Player not found." }, 404);
    const now = Date.now();
    c.get("changes").push(db.prepare("UPDATE players SET deleted_at = ?, updated_at = ? WHERE id = ? AND group_id = ?").bind(now, now, id, groupId), db.prepare("DELETE FROM group_player_emails WHERE group_id = ? AND player_id = ?").bind(groupId, id));
    return c.json({ ok: true });
  });
  app.get("/api/groups/:groupId/players/:playerId/profile", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const squash = await db.prepare("SELECT removed FROM group_squashes WHERE group_id = ?").bind(groupId).first();
    const profile = await loadPlayerProfile(db, groupId, c.req.param("playerId"), await matchViews(db, groupId), squash ? { removed: squash.removed } : null);
    return profile ? c.json({ profile }) : c.json({ error: "Player not found." }, 404);
  });
  app.get("/api/groups/:groupId/players/:playerId/history", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("playerId");
    const player = await db.prepare("SELECT id FROM players WHERE id = ? AND group_id = ?").bind(id, groupId).first();
    if (!player)
      return c.json({ error: "Player not found." }, 404);
    return c.json({ history: playerHistory(await matchViews(db, groupId), id) });
  });
  app.post("/api/groups/:groupId/players/:playerId/elo", groupWrite, async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Nothing to update." }, 400);
    const record = body;
    if (Object.keys(record).some((key) => key !== "elo" && key !== "reason"))
      return c.json({ error: "Nothing to update." }, 400);
    const elo = readElo(record.elo);
    if (elo === null)
      return c.json({ error: "Elo is a whole number from 100 to 1000." }, 400);
    if (record.reason !== undefined && (typeof record.reason !== "string" || cleanText(record.reason.trim()).length > MAX_REASON))
      return c.json({ error: "That reason is too long." }, 400);
    const reason = typeof record.reason === "string" && cleanText(record.reason.trim()) ? cleanText(record.reason.trim()) : "Manual elo edit";
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("playerId");
    const player = await db.prepare("SELECT id, elo FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL").bind(id, groupId).first();
    if (!player)
      return c.json({ error: "Player not found." }, 404);
    if (!await makeRoom(db, groupId, c.get("changes")))
      return c.json({ error: LOG_FULL_ERROR }, 400);
    const position = await nextPosition(db, groupId);
    const now = Date.now();
    const event = {
      id: crypto.randomUUID(),
      position,
      kind: "adjust",
      createdAt: now,
      updatedAt: now,
      payload: { playerId: id, elo, reason }
    };
    const changes = c.get("changes");
    changes.push(appendEvent(db, groupId, c.get("user").sub, event));
    const players = await recompute(db, groupId, position, changes, (log) => [...log, event]);
    return c.json({
      player: players.find((entry) => entry.id === id) ?? null,
      players
    });
  });
  app.get("/api/groups/:groupId/matches", async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const squash = await db.prepare("SELECT removed, squashed_at FROM group_squashes WHERE group_id = ?").bind(groupId).first();
    const limitRaw = Number(c.req.query("limit") ?? 100);
    const limit = Number.isInteger(limitRaw) ? Math.min(1000, Math.max(1, limitRaw)) : 100;
    const beforeRaw = c.req.query("before");
    const before = beforeRaw === undefined ? null : Number(beforeRaw);
    const log = await loadEvents(db, groupId);
    const older = before !== null && Number.isInteger(before) ? log.filter((event) => event.position < before) : log;
    const visible = older.slice(-limit);
    const kFactor = await getKFactor(db, groupId);
    const events = await matchViews(db, groupId, { log, visible, kFactor });
    const players = await loadPlayers(db, groupId, [], false);
    return c.json({
      kFactor,
      squashed: squash ? { removed: squash.removed, at: squash.squashed_at } : null,
      events,
      total: log.length,
      bench: {
        counts: matchSitOutCounts(log, players),
        matchCount: log.filter((event) => event.kind === "match").length
      }
    });
  });
  app.post("/api/groups/:groupId/matches", groupWrite, async (c) => {
    const body = await c.req.json().catch(() => null);
    const input = readMatchInput(body);
    if (!input)
      return c.json({ error: MATCH_ERROR }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    const tracked = input.teams.flatMap((team) => team.players.filter((player) => player.tracked).map((player) => player.id));
    if (!await trackedIdsExist(db, groupId, tracked))
      return c.json({ error: "Those players are no longer on this group's roster." }, 400);
    if (!await makeRoom(db, groupId, c.get("changes")))
      return c.json({ error: LOG_FULL_ERROR }, 400);
    const position = await nextPosition(db, groupId);
    const id = crypto.randomUUID();
    const now = Date.now();
    const kFactor = await getKFactor(db, groupId);
    const changes = c.get("changes");
    changes.push(pinLegacyK(db, groupId, kFactor));
    const payload = {
      ...input,
      formula: CONSERVED_FORMULA,
      k: kFactor
    };
    const event = {
      id,
      position,
      kind: "match",
      createdAt: now,
      updatedAt: now,
      payload
    };
    changes.push(appendEvent(db, groupId, c.get("user").sub, event));
    const players = await recompute(db, groupId, position, changes, (log) => [...log, event]);
    return c.json({ match: { id, position }, players }, 201);
  });
  const changeMatch = async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("matchId");
    const preview = c.req.method === "POST";
    if (preview && c.req.header("X-Group-Revision") !== String(c.get("access").rev))
      return c.json({ error: "Refresh the group before previewing this change." }, 409);
    const row = await findEvent(db, groupId, id);
    if (!row || row.kind !== "match")
      return c.json({ error: "Match not found." }, 404);
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Nothing to update." }, 400);
    const patch = body;
    if (preview && patch.remove === true && Object.keys(patch).length === 1) {
      const log = await loadEvents(db, groupId, true);
      return previewRatings(c, log.filter((event) => event.id !== id), row.position);
    }
    if (Object.keys(patch).some((key) => key !== "input" && key !== "position") || Object.keys(patch).length === 0)
      return c.json({ error: "Nothing to update." }, 400);
    if ("position" in patch && (typeof patch.position !== "number" || !Number.isInteger(patch.position)))
      return c.json({ error: "That position is not valid." }, 400);
    const changes = preview ? [] : c.get("changes");
    let from = row.position;
    let edited;
    if ("input" in patch) {
      const input = readMatchInput(patch.input);
      if (!input)
        return c.json({ error: MATCH_ERROR }, 400);
      const tracked = input.teams.flatMap((team) => team.players.filter((player) => player.tracked).map((player) => player.id));
      if (!await trackedIdsExist(db, groupId, tracked, true))
        return c.json({ error: "Those players are no longer on this group's roster." }, 400);
      let marker = {};
      try {
        const existing = JSON.parse(row.payload);
        const version = eventFormula(existing);
        if (version !== 1) {
          marker = { formula: version };
          if (isKFactor(existing.k))
            marker.k = existing.k;
          if (version === PLACEMENT_FORMULA) {
            if (!isPlacement(existing.places, existing.teams.length) || input.teams.length !== existing.teams.length)
              return c.json({
                error: "Editing a placement match cannot change the number of teams."
              }, 400);
            marker.places = existing.places;
          }
        }
      } catch {}
      edited = { ...input, ...marker };
      if (!preview)
        changes.push(db.prepare("UPDATE rating_events SET payload = ?, updated_at = ? WHERE id = ? AND group_id = ?").bind(JSON.stringify(edited), Date.now(), id, groupId));
    }
    const move = patch.position;
    const log = await loadEvents(db, groupId, true);
    const current = log.findIndex((entry) => entry.id === id);
    const event = log[current];
    if (!event || event.kind !== "match")
      return c.json({ error: "Match not found." }, 404);
    if (edited)
      event.payload = edited;
    if (typeof move === "number") {
      const target = Math.max(0, Math.min(log.length - 1, move));
      if (target !== current) {
        log.splice(current, 1);
        log.splice(target, 0, event);
        log.forEach((entry, position) => {
          if (entry.position === position)
            return;
          from = Math.min(from, entry.position, position);
          entry.position = position;
          if (!preview)
            changes.push(db.prepare("UPDATE rating_events SET position = ? WHERE id = ? AND group_id = ?").bind(position, entry.id, groupId));
        });
      }
    }
    if (preview)
      return previewRatings(c, log, from);
    const players = await recompute(db, groupId, from, changes, log);
    return c.json({ ok: true, players });
  };
  app.patch("/api/groups/:groupId/matches/:matchId", groupWrite, changeMatch);
  app.post("/api/groups/:groupId/matches/:matchId/preview", changeMatch);
  app.delete("/api/groups/:groupId/matches/:matchId", groupWrite, async (c) => {
    const db = c.get("db");
    const groupId = c.get("groupId");
    const id = c.req.param("matchId");
    const row = await findEvent(db, groupId, id);
    if (!row)
      return c.json({ error: "Match not found." }, 404);
    const changes = c.get("changes");
    changes.push(db.prepare("DELETE FROM rating_results WHERE event_id = ? AND group_id = ?").bind(id, groupId), db.prepare("DELETE FROM rating_events WHERE id = ? AND group_id = ?").bind(id, groupId));
    const players = await recompute(db, groupId, row.position, changes, (log) => log.filter((event) => event.id !== id));
    return c.json({ ok: true, players });
  });
  app.get("/api/groups/:groupId/settings", async (c) => c.json({ kFactor: await getKFactor(c.get("db"), c.get("groupId")) }));
  app.put("/api/groups/:groupId/settings", groupWrite, async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return c.json({ error: "Nothing to update." }, 400);
    const kFactor = body.kFactor;
    if (!isKFactor(kFactor))
      return c.json({ error: "K must be a whole number from 8 to 64." }, 400);
    const db = c.get("db");
    const groupId = c.get("groupId");
    c.get("changes").push(pinLegacyK(db, groupId, await getKFactor(db, groupId)), db.prepare("UPDATE groups SET k_factor = ?, updated_at = ? WHERE id = ?").bind(kFactor, Date.now(), groupId));
    const tags = (await loadTags(db, groupId)).map((tag) => tag.id);
    return c.json({
      kFactor,
      players: await loadPlayers(db, groupId, tags)
    });
  });
  app.get("/api/groups/:groupId/rounds", async (c) => {
    const result = await c.get("db").prepare("SELECT id, config, created_at FROM rounds WHERE group_id = ? ORDER BY created_at DESC, id DESC LIMIT 60").bind(c.get("groupId")).all();
    return c.json({
      rounds: result.results.map((row) => mapRound(row)).filter((round) => round !== null)
    });
  });
  app.notFound((c) => c.req.path === "/api" || c.req.path.startsWith("/api/") ? c.json({ error: "Endpoint not found." }, 404) : c.env.ASSETS ? c.env.ASSETS.fetch(c.req.raw) : c.text("Not found", 404));
  app.onError((_error, c) => c.json({ error: "Something went wrong. Please try again." }, 500));
  return app;
}
async function loadInvite(db, token) {
  if (!token || token.length > 128)
    return null;
  const row = await db.prepare(`SELECT i.id, i.group_id, i.role, g.name FROM group_invites i
       JOIN groups g ON g.id = i.group_id
       WHERE i.token_hash = ? AND i.revoked_at IS NULL AND g.deleted_at IS NULL
         AND (i.expires_at IS NULL OR i.expires_at > ?)`).bind(await hashInviteToken(token), Date.now()).first();
  if (!row)
    return null;
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    role: row.role === "editor" ? "editor" : "viewer"
  };
}

// server/vercel.ts
function connectDatabase(url, authToken) {
  try {
    return createLibsqlDatabase(url, authToken);
  } catch (error) {
    console.error("Teammaker: database connection failed", error);
    return;
  }
}
function readEnv() {
  const url = process.env.TURSO_DATABASE_URL;
  return {
    DB: url ? connectDatabase(url, process.env.TURSO_AUTH_TOKEN) : undefined,
    FREEBUFF_CLIENT_ID: process.env.FREEBUFF_CLIENT_ID,
    FREEBUFF_ISSUER: process.env.FREEBUFF_ISSUER,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    SESSION_SECRET: process.env.SESSION_SECRET,
    APP_ORIGIN: process.env.APP_ORIGIN
  };
}
var env;
var environment = () => env ??= readEnv();
var app = createApp();
async function handler(request) {
  try {
    const pass = (req) => Promise.resolve(app.fetch(req, environment()));
    const auth = getAuth(environment());
    return await (auth ? auth.wrap(pass)(request) : pass(request));
  } catch (error) {
    console.error("Teammaker: request failed", error);
    return Response.json({ error: "Sign-in setup is unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
var config = { maxDuration: 30 };
var vercel_default = getRequestListener(handler);
export {
  config,
  vercel_default as default
};
