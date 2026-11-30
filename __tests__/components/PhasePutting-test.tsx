import React from 'react';
import { render } from '@testing-library/react-native';
import PhasePutting from '../../components/PhasePutting';
import PuttingStatsInput from '../../components/PuttingStatsInput';

// Counts how often the putting entry is drawn, so a skipped re-render shows up as no new calls
jest.mock('../../components/PuttingStatsInput', () => ({
    __esModule: true,
    default: jest.fn(() => null),
}));

const mockPuttingStatsInput = PuttingStatsInput as unknown as jest.Mock;

const NO_SINS = { threePutts: false, doubleBogeys: false, bogeysPar5: false, bogeysInside9Iron: false, doubleChips: false, troubleOffTee: false, penalties: false };

const props = {
    holePar: 4,
    userScore: 4,
    deadlySinsValues: NO_SINS,
    puttingStats: null,
    puttingFirstPuttError: false,
    puttingSecondPuttError: false,
    puttingSecondPuttRequiredError: false,
    showPuttingInfo: false,
    onStatsChange: jest.fn(),
    onPuttCountChange: jest.fn(),
    onErrorChange: jest.fn(),
    onShowInfo: jest.fn(),
};

describe('PhasePutting', () => {
    beforeEach(() => jest.clearAllMocks());

    it('shouldNotRedrawThePuttingEntryWhenItsPropsAreUnchanged', () => {
        const { rerender } = render(<PhasePutting {...props} />);
        mockPuttingStatsInput.mockClear();

        rerender(<PhasePutting {...props} />);

        expect(mockPuttingStatsInput).not.toHaveBeenCalled();
    });

    it('shouldRedrawThePuttingEntryWhenTheScoreChanges', () => {
        const { rerender } = render(<PhasePutting {...props} />);
        mockPuttingStatsInput.mockClear();

        rerender(<PhasePutting {...props} userScore={5} />);

        expect(mockPuttingStatsInput).toHaveBeenCalled();
    });
});
