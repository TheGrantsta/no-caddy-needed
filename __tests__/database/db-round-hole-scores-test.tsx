import { replaceRoundHoleScores } from '../../database/db';
import { logError } from '../../service/ErrorLoggingService';

const mockStatementExecuteAsync = jest.fn();
const mockStatementFinalizeAsync = jest.fn().mockResolvedValue(undefined);
const mockPrepareAsync = jest.fn();
const mockWithTransactionAsync = jest.fn(async (task: () => Promise<void>) => task());

jest.mock('expo-sqlite', () => ({
    openDatabaseAsync: jest.fn(() => Promise.resolve({
        prepareAsync: mockPrepareAsync,
        withTransactionAsync: mockWithTransactionAsync,
    })),
    openDatabaseSync: jest.fn(() => ({ getAllSync: jest.fn(() => []), execSync: jest.fn() })),
}));

jest.mock('../../service/ErrorLoggingService', () => ({
    logError: jest.fn(),
}));

const scores = [
    { playerId: 1, score: 4 },
    { playerId: 2, score: 5 },
];

describe('replaceRoundHoleScores', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockPrepareAsync.mockResolvedValue({
            executeAsync: mockStatementExecuteAsync,
            finalizeAsync: mockStatementFinalizeAsync,
        });
        mockStatementExecuteAsync.mockResolvedValue(undefined);
    });

    it('shouldWriteTheWholeHoleInsideOneTransaction', async () => {
        await replaceRoundHoleScores(42, 3, 4, scores);

        expect(mockWithTransactionAsync).toHaveBeenCalledTimes(1);
    });

    it('shouldDeleteTheHoleThenInsertEachPlayerInsideTheTransaction', async () => {
        await replaceRoundHoleScores(42, 3, 4, scores);

        const sqls = mockPrepareAsync.mock.calls.map(call => call[0]);
        expect(sqls).toEqual([
            'DELETE FROM RoundHoleScores WHERE RoundId = $RoundId AND HoleNumber = $HoleNumber;',
            'INSERT INTO RoundHoleScores (RoundId, RoundPlayerId, HoleNumber, HolePar, Score) VALUES ($RoundId, $RoundPlayerId, $HoleNumber, $HolePar, $Score);',
            'INSERT INTO RoundHoleScores (RoundId, RoundPlayerId, HoleNumber, HolePar, Score) VALUES ($RoundId, $RoundPlayerId, $HoleNumber, $HolePar, $Score);',
        ]);
    });

    it('shouldReturnTrueWhenEveryRowIsWritten', async () => {
        expect(await replaceRoundHoleScores(42, 3, 4, scores)).toBe(true);
    });

    it('shouldReturnFalseAndLogWhenAnInsertFails', async () => {
        mockStatementExecuteAsync
            .mockResolvedValueOnce(undefined)
            .mockRejectedValueOnce(new Error('disk full'));

        expect(await replaceRoundHoleScores(42, 3, 4, scores)).toBe(false);
        expect(logError).toHaveBeenCalledWith('db.replaceRoundHoleScores', expect.any(Error));
    });
});
