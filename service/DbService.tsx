import { getTwoDigitDayAndMonth } from '@/utils/DateFormatter';
import { countHolePutts } from '@/utils/puttCount';
import { DEFAULT_QUICK_TOOLS, parseQuickTools, serializeQuickTools } from '@/utils/quickTools';
import type { DistanceUnit } from './UnitsService';
import {
    getWedgeChartDistanceNames,
    getWedgeChartEntries,
    insertWedgeChart,
    getAllDrillHistory,
    insertHoleDeadlySins,
    getDeadlySinsForRound,
    getAllDeadlySinsRoundTotals,
    getHoleDeadlySins,
    deleteHoleDeadlySinsByHole,
    getHolesWithSinsForRound,
    getRoundHoleScoresByHole,
    insertPuttingStats,
    getPuttingStats,
    deletePuttingStatsByHole,
    getAllPuttingStatsWithThreePutts,
    insertHoleSinDetails,
    getHoleSinDetails,
    getAllHoleSinDetails,
    deleteHoleSinDetailsByHole,
    updateRound,
    updateRoundStartTime,
    getRoundById,
    getRoundDates,
    getDistinctCourseNames,
    addHiddenRecent,
    insertRoundPlayer,
    getRoundPlayers,
    getRoundHoleScores,
    updateRoundHoleScore,
    updateRoundHoleParForHole,
    deleteRoundHoleScoresByHole,
    replaceRoundHoleScores,
    updateRoundTotalScore,
    getAllRoundsWithPlayersAndScores,
    getCompletedRoundCount,
    getSettings,
    saveSettings,
    getAllPracticeReminders,
    insertPracticeReminder,
    deletePracticeReminder,
    markPracticeReminderUpgraded,
    updatePracticeReminderNotificationId,
    getHoleParsForCourse,
    getAllHoleNotesForCourse,
    upsertHoleNote,
    deleteHoleNote,
    getAllRoundHoleScoresWithContext,
    getAllHoleDeadlySinsWithContext,
    getAllPuttingStatsWithContext,
} from '../database/db';

type WedgeChartClub = {
    club: string;
    distances: { name: string; distance: number }[];
};

export type WedgeChartData = {
    distanceNames: string[];
    clubs: WedgeChartClub[];
};

export const getWedgeChartService = (): WedgeChartData => {
    const nameRows = getWedgeChartDistanceNames() as { Id: number; Name: string; SortOrder: number }[];
    const entryRows = getWedgeChartEntries() as { Id: number; Club: string; DistanceName: string; Distance: number; ClubSortOrder: number; DistanceSortOrder: number }[];

    const distanceNames = nameRows.map(r => r.Name);

    const clubMap = new Map<string, { sortOrder: number; distances: { name: string; distance: number }[] }>();
    for (const entry of entryRows) {
        if (!clubMap.has(entry.Club)) {
            clubMap.set(entry.Club, { sortOrder: entry.ClubSortOrder, distances: [] });
        }
        clubMap.get(entry.Club)!.distances.push({ name: entry.DistanceName, distance: entry.Distance });
    }

    const clubs: WedgeChartClub[] = Array.from(clubMap.entries())
        .sort((a, b) => a[1].sortOrder - b[1].sortOrder)
        .map(([club, data]) => ({ club, distances: data.distances }));

    return { distanceNames, clubs };
};

export const saveWedgeChartService = async (data: WedgeChartData): Promise<boolean> => {
    const distanceNames = data.distanceNames.map((name, i) => ({ Name: name, SortOrder: i + 1 }));
    const entries: { Club: string; DistanceName: string; Distance: number; ClubSortOrder: number; DistanceSortOrder: number }[] = [];

    data.clubs.forEach((club, clubIndex) => {
        club.distances.forEach((d, distIndex) => {
            entries.push({
                Club: club.club,
                DistanceName: d.name,
                Distance: d.distance,
                ClubSortOrder: clubIndex + 1,
                DistanceSortOrder: distIndex + 1,
            });
        });
    });

    return insertWedgeChart(distanceNames, entries);
};

export type { RoundRow } from '../database/db';
export { insertDrillResult as insertDrillResultService } from '../database/db';

export const getAllDrillHistoryService = () => {
    let history: { Id: number; Name: string; Result: number; Score: number | null; Created_At: string; Timestamp: string }[] = [];

    getAllDrillHistory().forEach((drill) => {
        history.push({
            Id: drill.Id,
            Name: drill.Name,
            Result: drill.Result,
            Score: drill.Score ?? null,
            Created_At: getTwoDigitDayAndMonth(drill.Created_At),
            // Full timestamp for screens that need a real date (the day-month form above cannot be parsed back)
            Timestamp: drill.Created_At
        });
    })

    return history;
}

export type DeadlySinsRound = {
    Id: number;
    ThreePutts: number;
    DoubleBogeys: number;
    BogeysPar5: number;
    BogeysInside9Iron: number;
    DoubleChips: number;
    TroubleOffTee: number;
    Penalties: number;
    Total: number;
    RoundId: number | null;
    Created_At: string;
};

export type DeadlySinsValues = {
    threePutts: boolean;
    doubleBogeys: boolean;
    bogeysPar5: boolean;
    bogeysInside9Iron: boolean;
    doubleChips: boolean;
    troubleOffTee: boolean;
    penalties: boolean;
};

// One statement replaces the hole's sins, so a failed write cannot leave the hole with nothing saved
export const insertHoleDeadlySinsService = async (roundId: number, holeNumber: number, sins: DeadlySinsValues): Promise<boolean> => {
    return insertHoleDeadlySins(roundId, holeNumber, sins);
};

export const getHoleDeadlySinsService = (roundId: number, holeNumber: number): DeadlySinsValues | null => {
    const row = getHoleDeadlySins(roundId, holeNumber);
    if (!row) return null;
    return {
        threePutts: row.ThreePutts === 1,
        doubleBogeys: row.DoubleBogeys === 1,
        bogeysPar5: row.BogeysPar5 === 1,
        bogeysInside9Iron: row.BogeysInside9Iron === 1,
        doubleChips: row.DoubleChips === 1,
        troubleOffTee: row.TroubleOffTee === 1,
        penalties: row.Penalties === 1,
    };
};

export const getHoleScoresService = (roundId: number, holeNumber: number): { holePar: number; scores: Record<number, number> } | null => {
    const rows = getRoundHoleScoresByHole(roundId, holeNumber) as RoundHoleScore[];
    if (rows.length === 0) return null;
    return {
        holePar: rows[0].HolePar,
        scores: Object.fromEntries(rows.map(r => [r.RoundPlayerId, r.Score])),
    };
};

export const getHolesWithSinsForRoundService = (roundId: number): Set<number> => {
    const rows = getHolesWithSinsForRound(roundId) as { HoleNumber: number }[];
    return new Set(rows.map(r => r.HoleNumber));
};

export const replaceHoleDeadlySinsService = (roundId: number, holeNumber: number, sins: DeadlySinsValues): Promise<boolean> => {
    return insertHoleDeadlySinsService(roundId, holeNumber, sins);
};

// Sin totals for every round, or only the given rounds (read filtered from the database)
export const getAllDeadlySinsRoundsService = (roundIds?: Set<number>): DeadlySinsRound[] => {
    const ids = roundIds ? Array.from(roundIds) : undefined;
    const totals = getAllDeadlySinsRoundTotals(ids);
    const rounds = getRoundDates(ids);
    const roundMap = new Map(rounds.map(r => [r.Id, r.Created_At]));

    return totals.map(t => ({
        Id: t.RoundId,
        ThreePutts: t.ThreePutts ?? 0,
        DoubleBogeys: t.DoubleBogeys ?? 0,
        BogeysPar5: t.BogeysPar5 ?? 0,
        BogeysInside9Iron: t.BogeysInside9Iron ?? 0,
        DoubleChips: t.DoubleChips ?? 0,
        TroubleOffTee: t.TroubleOffTee ?? 0,
        Penalties: t.Penalties ?? 0,
        Total: t.Total ?? 0,
        RoundId: t.RoundId,
        Created_At: getTwoDigitDayAndMonth(roundMap.get(t.RoundId) ?? ''),
    }));
};

export const insertPuttingStatsService = async (roundId: number, holeNumber: number, firstPuttDistance: number, secondPuttDistance: number, secondPuttIsLong: boolean, greenInRegulation: boolean = false, puttCount?: number, girManual: boolean = false): Promise<boolean> => {
    // One statement replaces the hole's row, so a failed write cannot leave the hole with nothing saved
    return insertPuttingStats(roundId, holeNumber, firstPuttDistance, secondPuttDistance, secondPuttIsLong, greenInRegulation, puttCount, girManual);
};

export const getPuttingStatsService = (roundId: number, holeNumber: number): PuttingStats | null => {
    const rows = getPuttingStats(roundId, holeNumber);
    if (rows.length === 0) return null;
    const row = rows[0];
    return {
        Id: row.Id,
        RoundId: row.RoundId,
        HoleNumber: row.HoleNumber,
        FirstPuttDistance: row.FirstPuttDistance,
        SecondPuttDistance: row.SecondPuttDistance,
        SecondPuttIsLong: row.SecondPuttIsLong,
        PuttCount: row.PuttCount ?? null,
        GreenInRegulation: row.GreenInRegulation === 1,
        // True when the user set the green by hand, so it is not worked out again
        GirManual: row.GirManual === 1,
    };
};

const PUTTING_DISTANCE_BUCKETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 35, 40, 45, 50];

// A row's label is the distance it goes "up to": a putt is counted in the first row at or above its distance.
// Distances under a foot are not counted, and anything past the last row is counted in the last row.
const bucketForDistance = (distance: number, buckets: number[]): number | null => {
    if (distance < 1) return null;
    for (const b of buckets) {
        if (distance <= b) return b;
    }
    return buckets[buckets.length - 1];
};

const bucketPuttingDistance = (distance: number): number | null => bucketForDistance(distance, PUTTING_DISTANCE_BUCKETS);

export type PuttingMakeRate = {
    distance: number;
    makeRate: string;
    putts: number;
};

export const getPuttingMakeRatesService = (roundIds?: Set<number>): PuttingMakeRate[] => {
    const rows = getAllPuttingStatsWithThreePutts(roundIds ? Array.from(roundIds) : undefined);
    const stats = new Map<number, { total: number; made: number }>();

    rows.forEach((row) => {
        if (roundIds && (!row.RoundId || !roundIds.has(row.RoundId))) return;

        const firstBucket = bucketPuttingDistance(row.FirstPuttDistance);
        if (firstBucket !== null) {
            const current = stats.get(firstBucket) || { total: 0, made: 0 };
            current.total += 1;
            if (row.SecondPuttDistance === 0) current.made += 1;
            stats.set(firstBucket, current);
        }

        if (row.SecondPuttDistance > 0) {
            const secondBucket = bucketPuttingDistance(row.SecondPuttDistance);
            if (secondBucket !== null) {
                const current = stats.get(secondBucket) || { total: 0, made: 0 };
                current.total += 1;
                if (row.ThreePutts !== 1) current.made += 1;
                stats.set(secondBucket, current);
            }
        }
    });

    return PUTTING_DISTANCE_BUCKETS.map((distance) => {
        const bucket = stats.get(distance);
        return {
            distance,
            makeRate: bucket ? `${Math.round((bucket.made / bucket.total) * 100)}%` : '-',
            putts: bucket ? bucket.total : 0,
        };
    });
};

type UpAndDownRate = {
    rate: string;
    upAndDowns: number;
    attempts: number;
};

// Up and down = missed the green, then holed out in one putt. Attempts are missed-green holes.
export const getUpAndDownRateService = (roundIds?: Set<number>): UpAndDownRate => {
    const rows = getAllPuttingStatsWithThreePutts(roundIds ? Array.from(roundIds) : undefined);
    let attempts = 0;
    let upAndDowns = 0;

    rows.forEach((row) => {
        if (roundIds && !roundIds.has(row.RoundId)) return;
        if (row.GreenInRegulation === 1) return;

        attempts += 1;
        if (row.SecondPuttDistance === 0) upAndDowns += 1;
    });

    return {
        rate: attempts > 0 ? `${Math.round((upAndDowns / attempts) * 100)}%` : '-',
        upAndDowns,
        attempts,
    };
};

const PROXIMITY_DISTANCE_BUCKETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 35, 40, 45, 50];

const bucketProximityDistance = (distance: number): number | null => bucketForDistance(distance, PROXIMITY_DISTANCE_BUCKETS);

export type PuttingProximity = {
    distance: number;
    shortPercent: string;
    longPercent: string;
};

export const getPuttingProximityService = (threePuttOnly: boolean = false, roundIds?: Set<number>): PuttingProximity[] => {
    const rows = getAllPuttingStatsWithThreePutts(roundIds ? Array.from(roundIds) : undefined);
    const stats = new Map<number, { short: number; long: number }>();

    rows.forEach((row) => {
        if (roundIds && !roundIds.has(row.RoundId)) return;
        if (row.SecondPuttDistance > 0 && (!threePuttOnly || row.ThreePutts === 1)) {
            const bucket = bucketProximityDistance(row.FirstPuttDistance);
            if (bucket !== null) {
                const current = stats.get(bucket) || { short: 0, long: 0 };
                if (row.SecondPuttIsLong === 1) current.long += 1;
                else current.short += 1;
                stats.set(bucket, current);
            }
        }
    });

    return PROXIMITY_DISTANCE_BUCKETS.map((distance) => {
        const entry = stats.get(distance);
        if (!entry) {
            return {
                distance,
                shortPercent: '-',
                longPercent: '-',
            };
        }
        const total = entry.short + entry.long;
        return {
            distance,
            shortPercent: `${Math.round((entry.short / total) * 100)}%`,
            longPercent: `${Math.round((entry.long / total) * 100)}%`,
        };
    });
};

type HoleSinDetailsInput = {
    troubleOffTeeClub?: string;
    penaltyType?: string;
    bogeysInside9IronClub?: string;
    doubleChipsReason?: string;
};

export const PENALTY_TYPES = ['Out of bounds', 'Water hazard', 'Unplayable lie', 'Lost ball', 'Other 1-shot penalty', 'General penalty'] as const;

export const DOUBLE_CHIP_REASONS = ['Short sided', 'Chunked', 'Thinned', 'Hero shot', 'Wrong club selection', 'Wrong shot selection', 'Other'] as const;

// One statement replaces the hole's details, so a failed write cannot leave the hole with nothing saved
export const insertHoleSinDetailsService = async (roundId: number, holeNumber: number, details: HoleSinDetailsInput): Promise<boolean> => {
    return insertHoleSinDetails(roundId, holeNumber, details.troubleOffTeeClub, details.penaltyType, details.bogeysInside9IronClub, details.doubleChipsReason);
};

export const replaceHoleSinDetailsService = (roundId: number, holeNumber: number, details: HoleSinDetailsInput): Promise<boolean> =>
    insertHoleSinDetailsService(roundId, holeNumber, details);

export const getHoleSinDetailsService = (roundId: number, holeNumber: number): HoleSinDetails | null => {
    const rows = getHoleSinDetails(roundId, holeNumber);
    if (rows.length === 0) return null;
    const row = rows[0];
    return {
        Id: row.Id,
        RoundId: row.RoundId,
        HoleNumber: row.HoleNumber,
        TroubleOffTeeClub: row.TroubleOffTeeClub ?? undefined,
        PenaltyType: row.PenaltyType ?? undefined,
        BogeysInside9IronClub: row.BogeysInside9IronClub ?? undefined,
        DoubleChipsReason: row.DoubleChipsReason ?? undefined,
    };
};

export const getAllHoleSinDetailsService = (roundIds?: Set<number>): HoleSinDetails[] => {
    const rows = getAllHoleSinDetails(roundIds ? Array.from(roundIds) : undefined);
    return rows.map(row => ({
        Id: row.Id,
        RoundId: row.RoundId,
        HoleNumber: row.HoleNumber,
        TroubleOffTeeClub: row.TroubleOffTeeClub ?? undefined,
        PenaltyType: row.PenaltyType ?? undefined,
        BogeysInside9IronClub: row.BogeysInside9IronClub ?? undefined,
        DoubleChipsReason: row.DoubleChipsReason ?? undefined,
    }));
};

export const deleteRoundHoleScoresService = (roundId: number, holeNumber: number): Promise<boolean> =>
    deleteRoundHoleScoresByHole(roundId, holeNumber);

export const deletePuttingStatsService = (roundId: number, holeNumber: number): Promise<boolean> =>
    deletePuttingStatsByHole(roundId, holeNumber);

export const deleteHoleDeadlySinsService = (roundId: number, holeNumber: number): Promise<boolean> =>
    deleteHoleDeadlySinsByHole(roundId, holeNumber);

export const deleteHoleSinDetailsService = (roundId: number, holeNumber: number): Promise<boolean> =>
    deleteHoleSinDetailsByHole(roundId, holeNumber);

// Round types
export type Round = {
    Id: number;
    TotalScore: number;
    StrokeTotal: number | null;
    StartTime: string;
    EndTime: string | null;
    IsCompleted: number;
    CourseName: string | null;
    Created_At: string;
    HolesPlayed: number;
    IsScoreOnly: number;
    // The hole the round started on (1 to 18); rounds saved before shotgun starts began on hole 1
    StartHole?: number;
    // Calendar year the round was played; undefined when the stored date is unreadable
    Year?: number;
};

export type RoundHole = {
    Id: number;
    RoundId: number;
    HoleNumber: number;
    ScoreRelativeToPar: number;
};

export type RoundScorecard = {
    round: Round;
    holes: RoundHole[];
};

export type RoundPlayer = {
    Id: number;
    RoundId: number;
    PlayerName: string;
    IsUser: number;
    SortOrder: number;
};

export type RoundHoleScore = {
    Id: number;
    RoundId: number;
    RoundPlayerId: number;
    HoleNumber: number;
    HolePar: number;
    Score: number;
};

export type MultiplayerRoundScorecard = {
    round: Round;
    players: RoundPlayer[];
    holeScores: RoundHoleScore[];
};

export type ClubDistance = {
    Id: number;
    Club: string;
    CarryDistance: number;
    TotalDistance: number;
};

export type PuttingStats = {
    Id: number;
    RoundId: number;
    HoleNumber: number;
    FirstPuttDistance: number;
    SecondPuttDistance: number;
    SecondPuttIsLong: number;
    GreenInRegulation: boolean;
    GirManual: boolean;
    // The putt count stored on the hole; null on holes saved before it was stored
    PuttCount: number | null;
};

export type HoleSinDetails = {
    Id: number;
    RoundId: number;
    HoleNumber: number;
    TroubleOffTeeClub?: string;
    PenaltyType?: string;
    BogeysInside9IronClub?: string;
    DoubleChipsReason?: string;
};

export type RoundScoreBreakdown = {
    putts: number;
    threePutts: number;
    penalties: number;
    // Up-and-down rate for the round, e.g. '50%', or '-' when it had no attempts
    upAndDown: string;
    // Holes the round was hit in regulation on, and how many holes have putting data to judge them from
    greensInRegulation: number;
    holesWithPutting: number;
};

// Round services
// startHole is the hole the round starts on; a shotgun start can begin anywhere from 1 to 18
export { insertRound as startRoundService } from '../database/db';

// Changes the date a round was played on; the time of day is kept as the caller supplies it
export const updateRoundStartTimeService = async (roundId: number, startTime: Date): Promise<boolean> => {
    return updateRoundStartTime(roundId, startTime.toISOString());
};

export const endRoundService = async (roundId: number): Promise<boolean> => {
    const players = getRoundPlayers(roundId) as RoundPlayer[];
    const holeScores = getRoundHoleScores(roundId) as RoundHoleScore[];
    const userPlayer = players.find(p => p.IsUser === 1);
    const userScores = userPlayer ? holeScores.filter(s => s.RoundPlayerId === userPlayer.Id) : [];
    const totalScore = userScores.reduce((sum, s) => sum + (s.Score - s.HolePar), 0);
    return updateRound(roundId, totalScore);
};

export const getRoundScorecardService = (roundId: number): RoundScorecard | null => {
    const round = getRoundById(roundId) as Round | null;
    if (!round) return null;

    return { round: { ...round, Created_At: getTwoDigitDayAndMonth(round.Created_At) }, holes: [] };
};

export { getActiveRound as getActiveRoundService } from '../database/db';

// The completed rounds, newest first; a limit reads only that many
// How many rounds are completed, for the screens that only need the count
export const getCompletedRoundCountService = (): number => getCompletedRoundCount();

export const getAllRoundHistoryService = (limit?: number): Round[] => {
    return getAllRoundsWithPlayersAndScores(limit).map((row) => ({
        Id: row.Id,
        TotalScore: row.TotalScore,
        StrokeTotal: row.UserPlayerId ? (row.StrokeTotal ?? null) : null,
        StartTime: row.StartTime,
        EndTime: row.EndTime,
        IsCompleted: row.IsCompleted,
        CourseName: row.CourseName ?? null,
        Created_At: getTwoDigitDayAndMonth(row.Created_At),
        HolesPlayed: row.HolesPlayed ?? 0,
        IsScoreOnly: row.IsScoreOnly,
        Year: getYearOrUndefined(row.Created_At),
    }));
};

const getYearOrUndefined = (dateAsString: string): number | undefined => {
    const year = new Date(dateAsString).getFullYear();
    return Number.isNaN(year) ? undefined : year;
};

export { deleteRound as deleteRoundService } from '../database/db';

export const getRecentCourseNamesService = (): string[] => {
    const rows = getDistinctCourseNames() as { CourseName: string }[];
    return rows.map(r => r.CourseName);
};

export const getCourseHoleParsService = (courseName: string): Record<number, number> => {
    const rows = getHoleParsForCourse(courseName) as { HoleNumber: number; HolePar: number }[];
    return rows.reduce((acc, r) => ({ ...acc, [r.HoleNumber]: r.HolePar }), {} as Record<number, number>);
};

export const loadCourseNotesService = (courseName: string): Record<number, string> => {
    const rows = getAllHoleNotesForCourse(courseName) as { HoleNumber: number; Note: string }[];
    return rows.reduce((acc, r) => ({ ...acc, [r.HoleNumber]: r.Note }), {} as Record<number, string>);
};

export const saveHoleNoteService = async (courseName: string, holeNumber: number, note: string): Promise<boolean> => {
    if (note.trim() === '') {
        return deleteHoleNote(courseName, holeNumber);
    }
    return upsertHoleNote(courseName, holeNumber, note.trim());
};

export const hideCourseFromRecentsService = async (name: string): Promise<boolean> => {
    return addHiddenRecent('course', name);
};

// Multiplayer round services
export const addRoundPlayersService = async (roundId: number, playerNames: string[]): Promise<number[]> => {
    const ids: number[] = [];

    const userId = await insertRoundPlayer(roundId, 'You', 1, 0);
    if (userId === null) return [];
    ids.push(userId);

    for (let i = 0; i < playerNames.length; i++) {
        const playerId = await insertRoundPlayer(roundId, playerNames[i], 0, i + 1);
        if (playerId !== null) {
            ids.push(playerId);
        }
    }

    return ids;
};

export const addMultiplayerHoleScoresService = async (
    roundId: number,
    holeNumber: number,
    holePar: number,
    scores: { playerId: number; playerName: string; score: number }[]
): Promise<boolean> => {
    return replaceRoundHoleScores(roundId, holeNumber, holePar, scores.map(s => ({ playerId: s.playerId, score: s.score })));
};

export { getRoundPlayers as getRoundPlayersService } from '../database/db';

export { getHolesPlayedForRound as getHolesPlayedForRoundService } from '../database/db';

export const getMultiplayerScorecardService = (roundId: number): MultiplayerRoundScorecard | null => {
    const round = getRoundById(roundId) as Round | null;
    if (!round) return null;

    const players = getRoundPlayers(roundId) as RoundPlayer[];
    if (players.length === 0) return null;

    const holeScores = getRoundHoleScores(roundId) as RoundHoleScore[];
    return { round: { ...round, Created_At: getTwoDigitDayAndMonth(round.Created_At) }, players, holeScores };
};

// Club distance services
export { getClubDistances as getClubDistancesService } from '../database/db';

export { insertClubDistances as saveClubDistancesService } from '../database/db';

export const getDeadlySinsForRoundService = (roundId: number): DeadlySinsRound | null => {
    const r = getDeadlySinsForRound(roundId);
    if (!r) return null;
    const round = getRoundById(roundId);
    const total = (r.ThreePutts ?? 0) + (r.DoubleBogeys ?? 0) + (r.BogeysPar5 ?? 0) +
        (r.BogeysInside9Iron ?? 0) + (r.DoubleChips ?? 0) + (r.TroubleOffTee ?? 0) + (r.Penalties ?? 0);
    return {
        Id: roundId,
        ThreePutts: r.ThreePutts ?? 0,
        DoubleBogeys: r.DoubleBogeys ?? 0,
        BogeysPar5: r.BogeysPar5 ?? 0,
        BogeysInside9Iron: r.BogeysInside9Iron ?? 0,
        DoubleChips: r.DoubleChips ?? 0,
        TroubleOffTee: r.TroubleOffTee ?? 0,
        Penalties: r.Penalties ?? 0,
        Total: total,
        RoundId: roundId,
        Created_At: round ? getTwoDigitDayAndMonth(round.Created_At) : '',
    };
};

export const getRoundScoreBreakdownService = (roundId: number): RoundScoreBreakdown => {
    const sins = getDeadlySinsForRoundService(roundId);
    const threePutts = sins?.ThreePutts ?? 0;
    const penalties = sins?.Penalties ?? 0;

    const puttingStats = getAllPuttingStatsWithThreePutts([roundId]);
    const roundStats = puttingStats.filter((row) => row.RoundId === roundId);
    let putts = 0;
    // Each hole's putts are read the same way as on the hole list: the count stored on the hole
    roundStats.forEach((stat) => {
        putts += countHolePutts(stat, stat.ThreePutts === 1);
    });

    const upAndDown = getUpAndDownRateService(new Set([roundId])).rate;
    // A green is counted per hole that has putting data, so the count is out of the holes that were recorded
    const greensInRegulation = roundStats.filter((stat) => stat.GreenInRegulation === 1).length;

    return { putts, threePutts, penalties, upAndDown, greensInRegulation, holesWithPutting: roundStats.length };
};

// Settings services
export type AppSettings = {
    notificationsEnabled: boolean;
    voice: 'female' | 'male' | 'neutral';
    soundsEnabled: boolean;
    wedgeChartOnboardingSeen: boolean;
    distancesOnboardingSeen: boolean;
    playOnboardingSeen: boolean;
    homeOnboardingSeen: boolean;
    practiceOnboardingSeen: boolean;
    whatsNewVersionSeen: string;
    settingsOnboardingSeen: boolean;
    performOnboardingSeen: boolean;
    tempoBpm: number;
    units: DistanceUnit;
    skipStatsFlowEnabled: boolean;
    badHoleReassuranceEnabled: boolean;
    // The three Quick tools shown on Home, as option slugs in display order
    quickTools: string[];
};

export const getSettingsService = (): AppSettings => {
    const row = getSettings() as { Id: number; NotificationsEnabled: number; Voice: string; SoundsEnabled: number; WedgeChartOnboardingSeen: number; DistancesOnboardingSeen: number; PlayOnboardingSeen: number; HomeOnboardingSeen: number; PracticeOnboardingSeen: number; WhatsNewVersionSeen: string; SettingsOnboardingSeen: number; PerformOnboardingSeen: number; TempoBpm: number; Units: string; SkipStatsFlowEnabled: number; BadHoleReassuranceEnabled: number; QuickTools?: string } | null;

    if (!row) {
        return { notificationsEnabled: true, voice: 'female', soundsEnabled: true, wedgeChartOnboardingSeen: false, distancesOnboardingSeen: false, playOnboardingSeen: false, homeOnboardingSeen: false, practiceOnboardingSeen: false, whatsNewVersionSeen: '', settingsOnboardingSeen: false, performOnboardingSeen: false, tempoBpm: 60, units: 'yards', skipStatsFlowEnabled: false, badHoleReassuranceEnabled: true, quickTools: [...DEFAULT_QUICK_TOOLS] };
    }

    return {
        notificationsEnabled: row.NotificationsEnabled === 1,
        voice: (row.Voice ?? 'female') as 'female' | 'male' | 'neutral',
        soundsEnabled: (row.SoundsEnabled ?? 1) === 1,
        wedgeChartOnboardingSeen: row.WedgeChartOnboardingSeen === 1,
        distancesOnboardingSeen: row.DistancesOnboardingSeen === 1,
        playOnboardingSeen: row.PlayOnboardingSeen === 1,
        homeOnboardingSeen: row.HomeOnboardingSeen === 1,
        practiceOnboardingSeen: row.PracticeOnboardingSeen === 1,
        whatsNewVersionSeen: row.WhatsNewVersionSeen ?? '',
        settingsOnboardingSeen: row.SettingsOnboardingSeen === 1,
        performOnboardingSeen: row.PerformOnboardingSeen === 1,
        tempoBpm: row.TempoBpm ?? 60,
        units: (row.Units ?? 'yards') as DistanceUnit,
        skipStatsFlowEnabled: (row.SkipStatsFlowEnabled ?? 0) === 1,
        badHoleReassuranceEnabled: (row.BadHoleReassuranceEnabled ?? 1) === 1,
        quickTools: parseQuickTools(row.QuickTools ?? ''),
    };
};

export const saveSettingsService = async (settings: AppSettings): Promise<boolean> => {
    return saveSettings({
        notificationsEnabled: settings.notificationsEnabled ? 1 : 0,
        voice: settings.voice,
        soundsEnabled: settings.soundsEnabled ? 1 : 0,
        wedgeChartOnboardingSeen: settings.wedgeChartOnboardingSeen ? 1 : 0,
        distancesOnboardingSeen: settings.distancesOnboardingSeen ? 1 : 0,
        playOnboardingSeen: settings.playOnboardingSeen ? 1 : 0,
        homeOnboardingSeen: settings.homeOnboardingSeen ? 1 : 0,
        practiceOnboardingSeen: settings.practiceOnboardingSeen ? 1 : 0,
        whatsNewVersionSeen: settings.whatsNewVersionSeen,
        settingsOnboardingSeen: settings.settingsOnboardingSeen ? 1 : 0,
        performOnboardingSeen: settings.performOnboardingSeen ? 1 : 0,
        tempoBpm: settings.tempoBpm,
        units: settings.units,
        skipStatsFlowEnabled: settings.skipStatsFlowEnabled ? 1 : 0,
        badHoleReassuranceEnabled: settings.badHoleReassuranceEnabled ? 1 : 0,
        quickTools: serializeQuickTools(settings.quickTools),
    });
};

export type PracticeReminder = {
    Id: number;
    Label: string;
    ScheduledFor: string;
    NotificationId: string | null;
    // 1 once a one-off reminder has been replaced by its daily notification
    Upgraded: number;
};

export const getPracticeRemindersService = (): PracticeReminder[] => getAllPracticeReminders() as PracticeReminder[];

export const addPracticeReminderService = (label: string, scheduledFor: string, notificationId: string | null) =>
    insertPracticeReminder(label, scheduledFor, notificationId);

export const deletePracticeReminderService = (id: number) => deletePracticeReminder(id);

export const updatePracticeReminderNotificationIdService = (id: number, notificationId: string | null) =>
    updatePracticeReminderNotificationId(id, notificationId);

export const markPracticeReminderUpgradedService = (id: number, notificationId: string) =>
    markPracticeReminderUpgraded(id, notificationId);

export type ParAverages = {
    par3: number | null;
    par4: number | null;
    par5: number | null;
};

export const getParAveragesService = (rounds: Round[]): ParAverages => {
    const totals: Record<number, { sum: number; count: number }> = {};

    for (const round of rounds) {
        const players = getRoundPlayers(round.Id) as RoundPlayer[];
        const userPlayer = players.find(p => p.IsUser === 1);
        if (!userPlayer) continue;

        const holeScores = getRoundHoleScores(round.Id) as RoundHoleScore[];
        const userScores = holeScores.filter(s => s.RoundPlayerId === userPlayer.Id);

        for (const score of userScores) {
            const par = score.HolePar;
            if (!totals[par]) totals[par] = { sum: 0, count: 0 };
            totals[par].sum += score.Score;
            totals[par].count += 1;
        }
    }

    const avg = (par: number): number | null =>
        totals[par]?.count > 0 ? totals[par].sum / totals[par].count : null;

    return { par3: avg(3), par4: avg(4), par5: avg(5) };
};

export const updateScorecardService = async (
    roundId: number,
    updatedScores: { id: number; score: number }[],
    parChanges: { holeNumber: number; holePar: number }[] = []
): Promise<boolean> => {
    for (const s of updatedScores) {
        const success = await updateRoundHoleScore(s.id, s.score);
        if (!success) return false;
    }

    for (const p of parChanges) {
        const success = await updateRoundHoleParForHole(roundId, p.holeNumber, p.holePar);
        if (!success) return false;
    }

    return recalculateRoundTotalService(roundId);
};

// Stores the user's total (strokes relative to par) on the round, from the scores that are saved now
export const recalculateRoundTotalService = async (roundId: number): Promise<boolean> => {
    const players = getRoundPlayers(roundId) as RoundPlayer[];
    const holeScores = getRoundHoleScores(roundId) as RoundHoleScore[];
    const userPlayer = players.find(p => p.IsUser === 1);
    const userScores = userPlayer ? holeScores.filter(s => s.RoundPlayerId === userPlayer.Id) : [];
    const totalScore = userScores.reduce((sum, s) => sum + (s.Score - s.HolePar), 0);

    return updateRoundTotalScore(roundId, totalScore);
};

export type RoundHoleScoreDetail = {
    RoundId: number;
    CourseName: string | null;
    Created_At: string;
    HoleNumber: number;
    HolePar: number;
    Score: number;
};

export const getAllRoundHoleScoresDetailService = (): RoundHoleScoreDetail[] => {
    const rows = getAllRoundHoleScoresWithContext();
    return rows.map(row => ({
        RoundId: row.RoundId,
        CourseName: row.CourseName,
        Created_At: getTwoDigitDayAndMonth(row.Created_At),
        HoleNumber: row.HoleNumber,
        HolePar: row.HolePar,
        Score: row.Score,
    }));
};

export type HoleDeadlySinsDetail = {
    RoundId: number;
    CourseName: string | null;
    Created_At: string;
    HoleNumber: number;
    ThreePutts: number;
    DoubleBogeys: number;
    BogeysPar5: number;
    BogeysInside9Iron: number;
    DoubleChips: number;
    TroubleOffTee: number;
    Penalties: number;
};

export const getAllHoleDeadlySinsDetailService = (): HoleDeadlySinsDetail[] => {
    const rows = getAllHoleDeadlySinsWithContext();
    return rows.map(row => ({
        RoundId: row.RoundId,
        CourseName: row.CourseName,
        Created_At: getTwoDigitDayAndMonth(row.Created_At),
        HoleNumber: row.HoleNumber,
        ThreePutts: row.ThreePutts ?? 0,
        DoubleBogeys: row.DoubleBogeys ?? 0,
        BogeysPar5: row.BogeysPar5 ?? 0,
        BogeysInside9Iron: row.BogeysInside9Iron ?? 0,
        DoubleChips: row.DoubleChips ?? 0,
        TroubleOffTee: row.TroubleOffTee ?? 0,
        Penalties: row.Penalties ?? 0,
    }));
};

export type PuttingStatDetail = {
    RoundId: number;
    CourseName: string | null;
    Created_At: string;
    HoleNumber: number;
    FirstPuttDistance: number;
    SecondPuttDistance: number;
    SecondPuttIsLong: boolean;
    GreenInRegulation: boolean;
    // The putt count stored on the hole; null on holes saved before it was stored
    PuttCount: number | null;
};

export const getAllPuttingStatsDetailService = (): PuttingStatDetail[] => {
    const rows = getAllPuttingStatsWithContext();
    return rows.map(row => ({
        RoundId: row.RoundId,
        CourseName: row.CourseName,
        Created_At: getTwoDigitDayAndMonth(row.Created_At),
        HoleNumber: row.HoleNumber,
        FirstPuttDistance: row.FirstPuttDistance,
        SecondPuttDistance: row.SecondPuttDistance,
        SecondPuttIsLong: row.SecondPuttIsLong === 1,
        GreenInRegulation: row.GreenInRegulation === 1,
        PuttCount: row.PuttCount,
    }));
};
