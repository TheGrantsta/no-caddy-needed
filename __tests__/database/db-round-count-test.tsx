import { getCompletedRoundCount, getAllRoundsWithPlayersAndScores, initialize } from '../../database/db';
import { getCompletedRoundCountService } from '../../service/DbService';

const mockGetAllSync = jest.fn();
const mockExecAsync = jest.fn();

jest.mock('expo-sqlite', () => ({
    openDatabaseAsync: jest.fn(() => Promise.resolve({ execAsync: mockExecAsync, getAllSync: mockGetAllSync, execSync: jest.fn() })),
    openDatabaseSync: jest.fn(() => ({ getAllSync: mockGetAllSync, execSync: jest.fn() })),
}));

beforeAll(async () => {
    mockExecAsync.mockResolvedValue(undefined);
    mockGetAllSync.mockReturnValue([]);
    await initialize();
});

describe('getCompletedRoundCount', () => {
    beforeEach(() => {
        mockGetAllSync.mockReset();
        mockGetAllSync.mockReturnValue([]);
    });

    it('shouldCountOnlyCompletedRoundsInTheDatabase', () => {
        mockGetAllSync.mockReturnValue([{ RoundCount: 3 }]);

        expect(getCompletedRoundCount()).toBe(3);
        const sql = mockGetAllSync.mock.calls[0][0];
        expect(sql).toMatch(/COUNT\(\*\).*FROM Rounds WHERE IsCompleted = 1/s);
    });

    it('shouldReturnZeroWhenThereAreNoRows', () => {
        mockGetAllSync.mockReturnValue([]);

        expect(getCompletedRoundCount()).toBe(0);
    });

    it('shouldBeExposedThroughTheServiceLayerForTheScreens', () => {
        mockGetAllSync.mockReturnValue([{ RoundCount: 7 }]);

        expect(getCompletedRoundCountService()).toBe(7);
    });
});

describe('getAllRoundsWithPlayersAndScores limit', () => {
    beforeEach(() => {
        mockGetAllSync.mockReset();
        mockGetAllSync.mockReturnValue([]);
    });

    it('shouldLimitTheRowsReadWhenALimitIsGiven', () => {
        mockGetAllSync.mockReturnValue([]);

        getAllRoundsWithPlayersAndScores(10);

        expect(mockGetAllSync.mock.calls[0][0]).toMatch(/ORDER BY r\.Id DESC;?\s*LIMIT 10/);
    });

    it('shouldReadEveryRoundWhenNoLimitIsGiven', () => {
        mockGetAllSync.mockReturnValue([]);

        getAllRoundsWithPlayersAndScores();

        expect(mockGetAllSync.mock.calls[0][0]).not.toMatch(/LIMIT/);
    });
});
