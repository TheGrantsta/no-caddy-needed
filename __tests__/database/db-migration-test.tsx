import { initialize } from '../../database/db';
import * as _SQLite from 'expo-sqlite';

const mockExecAsync = jest.fn();
const mockGetAllSync = jest.fn();
const mockExecSync = jest.fn();
const _mockStatementExecuteAsync = jest.fn();
const _mockStatementFinalizeAsync = jest.fn().mockResolvedValue(undefined);
const mockPrepareAsync = jest.fn();

jest.mock('expo-sqlite', () => ({
    openDatabaseAsync: jest.fn(() => Promise.resolve({
        execAsync: mockExecAsync,
        prepareAsync: mockPrepareAsync,
        getAllSync: mockGetAllSync,
        execSync: mockExecSync,
    })),
    openDatabaseSync: jest.fn(() => ({ getAllSync: mockGetAllSync, execSync: mockExecSync })),
}));

describe('HoleDeadlySins table schema', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
        mockGetAllSync.mockReturnValue([]);
    });

    it('creates HoleDeadlySins table in initialize SQL', async () => {
        await initialize();

        const sql = mockExecAsync.mock.calls[0][0];
        expect(sql).toContain('HoleDeadlySins');
    });

    it('includes all seven sin columns in HoleDeadlySins DDL', async () => {
        await initialize();

        const sql = mockExecAsync.mock.calls[0][0];
        expect(sql).toContain('ThreePutts');
        expect(sql).toContain('DoubleBogeys');
        expect(sql).toContain('BogeysPar5');
        expect(sql).toContain('BogeysInside9Iron');
        expect(sql).toContain('DoubleChips');
        expect(sql).toContain('TroubleOffTee');
        expect(sql).toContain('Penalties');
    });

    it('includes RoundId and HoleNumber columns in HoleDeadlySins DDL', async () => {
        await initialize();

        const sql = mockExecAsync.mock.calls[0][0];
        expect(sql).toContain('RoundId');
        expect(sql).toContain('HoleNumber');
    });
});

describe('DROP TABLE IF EXISTS DeadlySinsRounds migration', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
        mockGetAllSync.mockReturnValue([]);
    });

    it('drops DeadlySinsRounds table after running amendments', async () => {
        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('DROP TABLE IF EXISTS DeadlySinsRounds;');
    });
});

describe('Settings table column migration', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
    });

    it('should add WedgeChartOnboardingSeen column when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN WedgeChartOnboardingSeen INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should add TotalDistance column to ClubDistances when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(ClubDistances)') return [
                { name: 'Id' },
                { name: 'Club' },
                { name: 'CarryDistance' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE ClubDistances ADD COLUMN TotalDistance INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should add TempoBpm column when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN TempoBpm INTEGER NOT NULL DEFAULT 60'
        );
    });

    it('should add DistancesOnboardingSeen column when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN DistancesOnboardingSeen INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should add PlayOnboardingSeen column when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN PlayOnboardingSeen INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should add HomeOnboardingSeen column when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN HomeOnboardingSeen INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should add PracticeOnboardingSeen column when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN PracticeOnboardingSeen INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should add SoundsEnabled column when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
                { name: 'Voice' },
                { name: 'WedgeChartOnboardingSeen' },
                { name: 'DistancesOnboardingSeen' },
                { name: 'PlayOnboardingSeen' },
                { name: 'HomeOnboardingSeen' },
                { name: 'PracticeOnboardingSeen' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN SoundsEnabled INTEGER NOT NULL DEFAULT 1'
        );
    });

    it('should add SkipStatsFlowEnabled column with DEFAULT 0 during migration', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
                { name: 'Voice' },
                { name: 'SoundsEnabled' },
                { name: 'WedgeChartOnboardingSeen' },
                { name: 'DistancesOnboardingSeen' },
                { name: 'PlayOnboardingSeen' },
                { name: 'HomeOnboardingSeen' },
                { name: 'PracticeOnboardingSeen' },
                { name: 'WhatsNewVersionSeen' },
                { name: 'SettingsOnboardingSeen' },
                { name: 'PerformOnboardingSeen' },
                { name: 'TempoBpm' },
                { name: 'Units' },
                // Note: SkipStatsFlowEnabled is missing — simulating an old Settings schema
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN SkipStatsFlowEnabled INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should add BadHoleReassuranceEnabled column when missing from Settings table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
                { name: 'Voice' },
                { name: 'SoundsEnabled' },
                { name: 'WedgeChartOnboardingSeen' },
                { name: 'DistancesOnboardingSeen' },
                { name: 'PlayOnboardingSeen' },
                { name: 'HomeOnboardingSeen' },
                { name: 'PracticeOnboardingSeen' },
                { name: 'WhatsNewVersionSeen' },
                { name: 'SettingsOnboardingSeen' },
                { name: 'PerformOnboardingSeen' },
                { name: 'TempoBpm' },
                { name: 'Units' },
                { name: 'SkipStatsFlowEnabled' },
                // Note: BadHoleReassuranceEnabled is missing — simulating an old Settings schema
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Settings ADD COLUMN BadHoleReassuranceEnabled INTEGER NOT NULL DEFAULT 1'
        );
    });

    it('should drop the retired pre-shot routine columns from Settings when they are still present', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
                { name: 'Voice' },
                { name: 'SoundsEnabled' },
                { name: 'WedgeChartOnboardingSeen' },
                { name: 'DistancesOnboardingSeen' },
                { name: 'PlayOnboardingSeen' },
                { name: 'HomeOnboardingSeen' },
                { name: 'PracticeOnboardingSeen' },
                { name: 'WhatsNewVersionSeen' },
                { name: 'SettingsOnboardingSeen' },
                { name: 'PerformOnboardingSeen' },
                { name: 'TempoBpm' },
                { name: 'Units' },
                { name: 'SkipStatsFlowEnabled' },
                { name: 'BadHoleReassuranceEnabled' },
                            { name: 'PreShotReminderEnabled' },
                { name: 'PreShotRoutineText' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE Settings DROP COLUMN PreShotReminderEnabled');
        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE Settings DROP COLUMN PreShotRoutineText');
    });

    it('adds the GirManual column to PuttingStats when it is missing', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE PuttingStats ADD COLUMN GirManual INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('adds the Upgraded column to PracticeReminders when it is missing', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE PracticeReminders ADD COLUMN Upgraded INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('creates the player lookup index on the round column', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const statements = mockExecSync.mock.calls.map((call: string[]) => call[0]);
        expect(statements).toContain('CREATE INDEX IF NOT EXISTS idx_RoundPlayers_Round ON RoundPlayers (RoundId);');
    });

    it('enforces one putting, sin and score row per hole with unique indexes', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const statements = mockExecSync.mock.calls.map((call: string[]) => call[0]);
        expect(statements).toEqual(expect.arrayContaining([
            'CREATE UNIQUE INDEX IF NOT EXISTS uq_PuttingStats_RoundHole ON PuttingStats (RoundId, HoleNumber);',
            'CREATE UNIQUE INDEX IF NOT EXISTS uq_HoleDeadlySins_RoundHole ON HoleDeadlySins (RoundId, HoleNumber);',
            'CREATE UNIQUE INDEX IF NOT EXISTS uq_HoleSinDetails_RoundHole ON HoleSinDetails (RoundId, HoleNumber);',
            'CREATE UNIQUE INDEX IF NOT EXISTS uq_RoundHoleScores_RoundPlayerHole ON RoundHoleScores (RoundId, RoundPlayerId, HoleNumber);',
        ]));
    });

    it('removes the old non-unique hole indexes so the unique ones can take their place', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const statements = mockExecSync.mock.calls.map((call: string[]) => call[0]);
        expect(statements).toEqual(expect.arrayContaining([
            'DROP INDEX IF EXISTS idx_PuttingStats_RoundHole;',
            'DROP INDEX IF EXISTS idx_HoleDeadlySins_RoundHole;',
            'DROP INDEX IF EXISTS idx_HoleSinDetails_RoundHole;',
            'DROP INDEX IF EXISTS idx_RoundHoleScores_RoundHole;',
        ]));
    });

    it('keeps the newest row for each hole before a unique index is created, so existing duplicates do not block it', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const statements = mockExecSync.mock.calls.map((call: string[]) => call[0]);
        const dedupeAt = statements.indexOf('DELETE FROM PuttingStats WHERE Id NOT IN (SELECT MAX(Id) FROM PuttingStats GROUP BY RoundId, HoleNumber);');
        const indexAt = statements.findIndex((sql: string) => sql.includes('CREATE UNIQUE INDEX IF NOT EXISTS uq_PuttingStats_RoundHole'));
        expect(dedupeAt).toBeGreaterThanOrEqual(0);
        expect(indexAt).toBeGreaterThan(dedupeAt);
    });

    it('keeps the newest sin, sin detail and score row for each hole before their unique indexes are created', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const statements = mockExecSync.mock.calls.map((call: string[]) => call[0]);
        expect(statements).toEqual(expect.arrayContaining([
            'DELETE FROM HoleDeadlySins WHERE Id NOT IN (SELECT MAX(Id) FROM HoleDeadlySins GROUP BY RoundId, HoleNumber);',
            'DELETE FROM HoleSinDetails WHERE Id NOT IN (SELECT MAX(Id) FROM HoleSinDetails GROUP BY RoundId, HoleNumber);',
            'DELETE FROM RoundHoleScores WHERE Id NOT IN (SELECT MAX(Id) FROM RoundHoleScores GROUP BY RoundId, RoundPlayerId, HoleNumber);',
        ]));
        const sinDedupeAt = statements.indexOf('DELETE FROM HoleDeadlySins WHERE Id NOT IN (SELECT MAX(Id) FROM HoleDeadlySins GROUP BY RoundId, HoleNumber);');
        const sinIndexAt = statements.findIndex((sql: string) => sql.includes('CREATE UNIQUE INDEX IF NOT EXISTS uq_HoleDeadlySins_RoundHole'));
        expect(sinIndexAt).toBeGreaterThan(sinDedupeAt);
    });

    it('backfills the green flag from the saved score and putt count, and only where a score exists', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const sqls = mockExecSync.mock.calls.map((call: string[]) => call[0]);
        const greenBackfill = sqls.find((sql: string) => sql.includes('UPDATE PuttingStats SET GreenInRegulation'));
        expect(greenBackfill).toBeDefined();
        // A chip-in (no putts) is never a green, as on the hole screen
        expect(greenBackfill).toMatch(/CASE WHEN PuttCount > 0/);
        // The score comes from the signed-in player's row for that hole, against par minus two
        expect(greenBackfill).toMatch(/rp\.IsUser = 1/);
        expect(greenBackfill).toMatch(/rhs\.Score - PuttingStats\.PuttCount <= rhs\.HolePar - 2/);
        // Only rows with a putt count and a score are rewritten, and a green the user set by hand is never recalculated
        expect(greenBackfill).toMatch(/WHERE GirManual = 0 AND PuttCount IS NOT NULL AND EXISTS/);
    });

    it('backfills the putt count for holes saved before it was stored, and only those', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            expect.stringMatching(/UPDATE PuttingStats\s+SET PuttCount = [\s\S]*WHERE PuttCount IS NULL/)
        );
    });

    it('should drop the write-only Updated_At column from an existing HoleNotes table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(HoleNotes)') return [{ name: 'Id' }, { name: 'Updated_At' }];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE HoleNotes DROP COLUMN Updated_At');
    });

    it('should drop the write-only Created_At column from an existing PracticeReminders table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(PracticeReminders)') return [{ name: 'Id' }, { name: 'Created_At' }];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE PracticeReminders DROP COLUMN Created_At');
    });

    it('should drop the unused DrillId column from an existing DrillHistory table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(DrillHistory)') return [{ name: 'Id' }, { name: 'DrillId' }, { name: 'Score' }];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE DrillHistory DROP COLUMN DrillId');
    });

    it('should drop the unused ReviewPromptShown column from an existing Settings table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [{ name: 'Id' }, { name: 'ReviewPromptShown' }];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE Settings DROP COLUMN ReviewPromptShown');
    });

    it('should drop the unused Theme column from an existing Settings table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [{ name: 'Id' }, { name: 'Theme' }];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE Settings DROP COLUMN Theme');
    });

    it('should not alter Settings table when all columns already exist', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
                { name: 'NotificationsEnabled' },
                { name: 'Voice' },
                { name: 'SoundsEnabled' },
                { name: 'WedgeChartOnboardingSeen' },
                { name: 'DistancesOnboardingSeen' },
                { name: 'PlayOnboardingSeen' },
                { name: 'HomeOnboardingSeen' },
                { name: 'PracticeOnboardingSeen' },
                { name: 'WhatsNewVersionSeen' },
                { name: 'SettingsOnboardingSeen' },
                { name: 'PerformOnboardingSeen' },
                { name: 'TempoBpm' },
                { name: 'Units' },
                { name: 'SkipStatsFlowEnabled' },
                { name: 'BadHoleReassuranceEnabled' },
                { name: 'QuickTools' },
            ];
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'CoursePar' },
            ];
            return [];
        });

        await initialize();

        const settingsAlterCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('Settings')
        );
        expect(settingsAlterCalls).toHaveLength(0);
    });
});

describe('Rounds table IsScoreOnly column migration', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
    });

    it('should add IsScoreOnly column when missing from Rounds table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'TotalScore' },
                { name: 'CourseName' },
            ];
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE Rounds ADD COLUMN IsScoreOnly INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('should not add IsScoreOnly when it already exists in Rounds table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Rounds)') return [
                { name: 'Id' },
                { name: 'TotalScore' },
                { name: 'IsScoreOnly' },
                { name: 'StartHole' },
                { name: 'CourseName' },
            ];
            if (sql === 'PRAGMA table_info(Settings)') return [
                { name: 'Id' },
            ];
            return [];
        });

        await initialize();

        const roundsAlterCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('ALTER TABLE Rounds')
        );
        expect(roundsAlterCalls).toHaveLength(0);
    });

    it('should include IsScoreOnly in the base Rounds CREATE TABLE DDL', async () => {
        mockExecAsync.mockResolvedValue(undefined);
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const sql = mockExecAsync.mock.calls[0][0];
        expect(sql).toContain('IsScoreOnly');
    });
});


describe('DrillHistory table schema', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
        mockGetAllSync.mockReturnValue([]);
    });

    it('creates DrillHistory table in initialize SQL', async () => {
        await initialize();

        const sql = mockExecAsync.mock.calls[0][0];
        expect(sql).toContain('CREATE TABLE IF NOT EXISTS DrillHistory');
    });

    it('DrillHistory DDL does not include DrillId column', async () => {
        await initialize();

        const sql = mockExecAsync.mock.calls[0][0];
        expect(sql).not.toMatch(/DrillHistory \(Id[^;]*DrillId/);
    });
});

describe('old Drills to DrillHistory rename migration', () => {
    const allSettingsCols = [
        { name: 'Id' }, { name: 'Theme' }, { name: 'NotificationsEnabled' },
        { name: 'Voice' }, { name: 'SoundsEnabled' },
        { name: 'WedgeChartOnboardingSeen' }, { name: 'DistancesOnboardingSeen' },
        { name: 'PlayOnboardingSeen' }, { name: 'HomeOnboardingSeen' },
        { name: 'PracticeOnboardingSeen' }, 
    ];
    const allDeadlySinsCols = [
        { name: 'Id' }, { name: 'ThreePutts' }, { name: 'DoubleBogeys' },
        { name: 'BogeysPar5' }, { name: 'BogeysInside9Iron' }, { name: 'DoubleChips' },
        { name: 'TroubleOffTee' }, { name: 'Penalties' }, { name: 'Total' },
        { name: 'RoundId' }, { name: 'Created_At' }, { name: 'MappedCorrectly' },
    ];
    const allDrillHistoryCols = [
        { name: 'Id' }, { name: 'Name' }, { name: 'Result' }, { name: 'DrillId' }, { name: 'Created_At' },
    ];
    const oldDrillsCols = [
        { name: 'Id' }, { name: 'Name' }, { name: 'Result' }, { name: 'Created_At' },
    ];
    const newDrillsCols = [
        { name: 'Id' }, { name: 'Category' }, { name: 'Label' }, { name: 'IconName' },
        { name: 'Target' }, { name: 'Objective' }, { name: 'SetUp' }, { name: 'HowToPlay' }, { name: 'IsActive' },
    ];

    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
    });

    it('renames old Drills table to DrillHistory when Name column exists in Drills and DrillHistory does not exist', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return oldDrillsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return [];
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE Drills RENAME TO DrillHistory');
    });

    it('does not rename when DrillHistory already exists (prevents crash on re-launch after failed migration)', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return oldDrillsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return allDrillHistoryCols;
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            return [];
        });

        await initialize();

        const renameCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('Drills') && call[0].includes('RENAME')
        );
        expect(renameCalls).toHaveLength(0);
    });

    it('copies old Drills data into DrillHistory and drops old Drills when both tables exist', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return oldDrillsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return allDrillHistoryCols;
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'INSERT INTO DrillHistory (Name, Result, Created_At) SELECT Name, Result, Created_At FROM Drills'
        );
        expect(mockExecSync).toHaveBeenCalledWith('DROP TABLE Drills');
    });

    it('does not rename when Drills table has Category column (new schema)', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return newDrillsCols;
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return allDrillHistoryCols;
            return [];
        });

        await initialize();

        const renameCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('Drills') && call[0].includes('RENAME')
        );
        expect(renameCalls).toHaveLength(0);
    });

    it('does not rename when Drills PRAGMA returns empty (table does not exist)', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return [];
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return allDrillHistoryCols;
            return [];
        });

        await initialize();

        const renameCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('Drills') && call[0].includes('RENAME')
        );
        expect(renameCalls).toHaveLength(0);
    });

    it('renames old Drills to DrillHistory before executing CREATE TABLE statements', async () => {
        const callLog: string[] = [];
        mockExecSync.mockImplementation((sql: string) => {
            callLog.push(`sync:${sql}`);
        });
        mockExecAsync.mockImplementation(async (sql: string) => {
            callLog.push(`async:${sql.trim().substring(0, 50)}`);
            return undefined;
        });
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return oldDrillsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return [];
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            return [];
        });

        await initialize();

        const renameIdx = callLog.findIndex(e => e.includes('RENAME TO DrillHistory'));
        const createIdx = callLog.findIndex(e => e.includes('CREATE TABLE'));
        expect(renameIdx).toBeGreaterThan(-1);
        expect(createIdx).toBeGreaterThan(-1);
        expect(renameIdx).toBeLessThan(createIdx);
    });
});

describe('DrillHistory DrillId column removal', () => {
    const allSettingsCols = [
        { name: 'Id' }, { name: 'Theme' }, { name: 'NotificationsEnabled' },
        { name: 'Voice' }, { name: 'SoundsEnabled' },
        { name: 'WedgeChartOnboardingSeen' }, { name: 'DistancesOnboardingSeen' },
        { name: 'PlayOnboardingSeen' }, { name: 'HomeOnboardingSeen' },
        { name: 'PracticeOnboardingSeen' }, 
    ];
    const allDeadlySinsCols = [
        { name: 'Id' }, { name: 'ThreePutts' }, { name: 'DoubleBogeys' },
        { name: 'BogeysPar5' }, { name: 'BogeysInside9Iron' }, { name: 'DoubleChips' },
        { name: 'TroubleOffTee' }, { name: 'Penalties' }, { name: 'Total' },
        { name: 'RoundId' }, { name: 'Created_At' }, { name: 'MappedCorrectly' },
    ];
    const newDrillsCols = [
        { name: 'Id' }, { name: 'Category' }, { name: 'Label' }, { name: 'IconName' },
        { name: 'Target' }, { name: 'Objective' }, { name: 'SetUp' }, { name: 'HowToPlay' }, { name: 'IsActive' },
    ];

    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
    });

    it('does not re-add DrillId column to DrillHistory', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return newDrillsCols;
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return [
                { name: 'Id' }, { name: 'Name' }, { name: 'Result' }, { name: 'Created_At' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).not.toHaveBeenCalledWith(
            'ALTER TABLE DrillHistory ADD COLUMN DrillId INTEGER'
        );
    });

    it('drops DrillId from an existing DrillHistory table', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return newDrillsCols;
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return [
                { name: 'Id' }, { name: 'Name' }, { name: 'Result' }, { name: 'DrillId' }, { name: 'Score' }, { name: 'Created_At' },
            ];
            return [];
        });

        await initialize();

        const drillHistoryAlterCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('DrillHistory')
        );
        expect(drillHistoryAlterCalls).toEqual([['ALTER TABLE DrillHistory DROP COLUMN DrillId']]);
    });

    it('adds Score column to DrillHistory when missing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return newDrillsCols;
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return [
                { name: 'Id' }, { name: 'Name' }, { name: 'Result' }, { name: 'DrillId' }, { name: 'Created_At' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE DrillHistory ADD COLUMN Score INTEGER'
        );
    });

    it('does not add Score when already present in DrillHistory', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [];
            if (sql === 'PRAGMA table_info(Drills)') return newDrillsCols;
            if (sql === 'PRAGMA table_info(Settings)') return allSettingsCols;
            if (sql === 'PRAGMA table_info(Rounds)') return [{ name: 'Id' }];
            if (sql === 'PRAGMA table_info(DeadlySinsRounds)') return allDeadlySinsCols;
            if (sql === 'PRAGMA table_info(DrillHistory)') return [
                { name: 'Id' }, { name: 'Name' }, { name: 'Result' }, { name: 'DrillId' }, { name: 'Score' }, { name: 'Created_At' },
            ];
            return [];
        });

        await initialize();

        const scoreAlterCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('ALTER TABLE DrillHistory') && call[0].includes('Score')
        );
        expect(scoreAlterCalls).toHaveLength(0);
    });
});


describe('Tiger5Rounds to DeadlySinsRounds rename migration', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
    });

    it('renames Tiger5Rounds to DeadlySinsRounds when Tiger5Rounds exists', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(Tiger5Rounds)') return [
                { name: 'Id' }, { name: 'ThreePutts' }, { name: 'DoubleBogeys' },
                { name: 'BogeysPar5' }, { name: 'BogeysInside9Iron' }, { name: 'DoubleChips' },
                { name: 'Total' }, { name: 'Created_At' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith('ALTER TABLE Tiger5Rounds RENAME TO DeadlySinsRounds');
    });

    it('does not rename when Tiger5Rounds does not exist', async () => {
        mockGetAllSync.mockReturnValue([]);

        await initialize();

        const renameCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('RENAME')
        );
        expect(renameCalls).toHaveLength(0);
    });
});

describe('Rounds IsScoreOnly post-migration inference', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExecAsync.mockResolvedValue(undefined);
        mockGetAllSync.mockReturnValue([]);
    });

    it('infers IsScoreOnly=1 for completed rounds with no putting stats', async () => {
        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            expect.stringContaining('UPDATE Rounds SET IsScoreOnly = 1')
        );
        expect(mockExecSync).toHaveBeenCalledWith(
            expect.stringContaining('WHERE IsCompleted = 1 AND Id NOT IN')
        );
        expect(mockExecSync).toHaveBeenCalledWith(
            expect.stringContaining('SELECT DISTINCT RoundId FROM PuttingStats')
        );
    });

    it('does not infer score-only for a round that recorded a deadly sin, even with no putting stats', async () => {
        await initialize();

        const updateCall = mockExecSync.mock.calls.find(
            (call: string[]) => call[0].includes('UPDATE Rounds SET IsScoreOnly = 1')
        );
        expect(updateCall?.[0]).toContain('SELECT DISTINCT RoundId FROM HoleDeadlySins');
    });

    it('only updates completed rounds without putting stats', async () => {
        await initialize();

        // Verify the UPDATE statement uses the correct WHERE clause:
        // - IsCompleted = 1: only completed rounds
        // - Id NOT IN (... PuttingStats): only rounds without any putting stats
        const updateCalls = mockExecSync.mock.calls.filter(
            (call: string[]) => call[0].includes('UPDATE Rounds SET IsScoreOnly = 1')
        );
        expect(updateCalls.length).toBeGreaterThan(0);
        expect(updateCalls[0][0]).toContain('WHERE IsCompleted = 1');
        expect(updateCalls[0][0]).toContain('NOT IN');
        expect(updateCalls[0][0]).toContain('PuttingStats');
    });
});

describe('PuttingStats GreenInRegulation migration', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('shouldAddGreenInRegulationColumnToPuttingStatsWhenMissing', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(PuttingStats)') return [
                { name: 'Id' },
                { name: 'RoundId' },
                { name: 'HoleNumber' },
                { name: 'FirstPuttDistance' },
                { name: 'SecondPuttDistance' },
                { name: 'SecondPuttIsLong' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).toHaveBeenCalledWith(
            'ALTER TABLE PuttingStats ADD COLUMN GreenInRegulation INTEGER NOT NULL DEFAULT 0'
        );
    });

    it('shouldNotAddGreenInRegulationColumnWhenAlreadyPresent', async () => {
        mockGetAllSync.mockImplementation((sql: string) => {
            if (sql === 'PRAGMA table_info(PuttingStats)') return [
                { name: 'Id' },
                { name: 'GreenInRegulation' },
            ];
            return [];
        });

        await initialize();

        expect(mockExecSync).not.toHaveBeenCalledWith(
            expect.stringContaining('ADD COLUMN GreenInRegulation')
        );
    });
});
