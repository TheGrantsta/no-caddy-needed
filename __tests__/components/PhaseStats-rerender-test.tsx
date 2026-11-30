import React from 'react';
import { render } from '@testing-library/react-native';
import PhaseStats from '../../components/PhaseStats';
import DeadlySinsTally from '../../components/DeadlySinsTally';

// Counts how often the sins card is drawn, so a skipped re-render shows up as no new calls
jest.mock('../../components/DeadlySinsTally', () => ({
    __esModule: true,
    default: jest.fn(() => null),
}));

const mockTally = DeadlySinsTally as unknown as jest.Mock;

const NO_SINS = { threePutts: false, doubleBogeys: false, bogeysPar5: false, bogeysInside9Iron: false, doubleChips: false, troubleOffTee: false, penalties: false };

const noop = jest.fn();
const props = {
    holeNumber: 3,
    holePar: 4,
    sins: NO_SINS,
    onSinsChange: noop,
    players: [],
    userScore: 4,
    clubDistances: [],
    sinDetailsClubError: false,
    onOffTeeClubChange: noop,
    sinDetailsPenaltyError: false,
    onPenaltyTypeChange: noop,
    sinDetailsBogeysClubError: false,
    onBogeysClubChange: noop,
    sinDetailsDoubleChipReasonError: false,
    onDoubleChipReasonChange: noop,
};

describe('PhaseStats re-rendering', () => {
    beforeEach(() => jest.clearAllMocks());

    it('shouldNotRedrawTheSinsCardWhenItsPropsAreUnchanged', () => {
        const { rerender } = render(<PhaseStats {...props} />);
        mockTally.mockClear();

        rerender(<PhaseStats {...props} />);

        expect(mockTally).not.toHaveBeenCalled();
    });

    it('shouldRedrawTheSinsCardWhenTheHoleChanges', () => {
        const { rerender } = render(<PhaseStats {...props} />);
        mockTally.mockClear();

        rerender(<PhaseStats {...props} holeNumber={4} />);

        expect(mockTally).toHaveBeenCalled();
    });
});
