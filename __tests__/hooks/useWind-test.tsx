import { renderHook, act, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { fetchWind } from '../../service/WeatherService';
import { useWind, useCompassHeading } from '../../hooks/useWind';

jest.mock('expo-location', () => ({
    requestForegroundPermissionsAsync: jest.fn(),
    watchHeadingAsync: jest.fn(),
    getCurrentPositionAsync: jest.fn(),
    hasServicesEnabledAsync: jest.fn(),
    getForegroundPermissionsAsync: jest.fn(),
}));

jest.mock('../../service/WeatherService', () => ({
    fetchWind: jest.fn(),
}));

const mockRequestPermission = Location.requestForegroundPermissionsAsync as jest.Mock;
const mockWatchHeading = Location.watchHeadingAsync as jest.Mock;
const mockGetPosition = Location.getCurrentPositionAsync as jest.Mock;
const mockHasServices = Location.hasServicesEnabledAsync as jest.Mock;
const mockGetPermission = Location.getForegroundPermissionsAsync as jest.Mock;
const mockFetchWind = fetchWind as jest.Mock;

describe('useWind', () => {
    let warnSpy: jest.SpyInstance;
    let logSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.clearAllMocks();
        warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
        logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
        mockHasServices.mockResolvedValue(true);
        mockGetPermission.mockResolvedValue({ status: 'granted' });
        mockRequestPermission.mockResolvedValue({ status: 'granted' });
        mockWatchHeading.mockResolvedValue({ remove: jest.fn() });
        mockGetPosition.mockResolvedValue({ coords: { latitude: 52.5, longitude: 13.4 } });
    });

    afterEach(() => {
        warnSpy.mockRestore();
        logSpy.mockRestore();
    });

    it('startsWithNullWindAndZeroHeading', () => {
        const { result } = renderHook(() => useWind());
        expect(result.current.wind).toBeNull();
        expect(result.current.heading).toBe(0);
        expect(result.current.locationIssue).toBeNull();
    });

    it('doesNotSubscribeToTheCompassUnlessHeadingIsTracked', async () => {
        renderHook(() => useWind());
        await act(async () => {});

        expect(mockWatchHeading).not.toHaveBeenCalled();
    });

    it('requestsPermissionAndSubscribesToHeadingOnMount', async () => {
        renderHook(() => useWind({ trackHeading: true }));
        await waitFor(() => expect(mockWatchHeading).toHaveBeenCalled());
        expect(mockRequestPermission).toHaveBeenCalled();
    });

    it('updatesHeadingFromTrueHeadingWhenAvailable', async () => {
        let headingCb: (h: { trueHeading: number; magHeading: number }) => void = () => {};
        mockWatchHeading.mockImplementation(async (cb: any) => {
            headingCb = cb;
            return { remove: jest.fn() };
        });

        const { result } = renderHook(() => useWind({ trackHeading: true }));
        await waitFor(() => expect(mockWatchHeading).toHaveBeenCalled());

        act(() => headingCb({ trueHeading: 123, magHeading: 120 }));
        expect(result.current.heading).toBe(123);
    });

    it('fallsBackToMagHeadingWhenTrueHeadingNegative', async () => {
        let headingCb: (h: { trueHeading: number; magHeading: number }) => void = () => {};
        mockWatchHeading.mockImplementation(async (cb: any) => {
            headingCb = cb;
            return { remove: jest.fn() };
        });

        const { result } = renderHook(() => useWind({ trackHeading: true }));
        await waitFor(() => expect(mockWatchHeading).toHaveBeenCalled());

        act(() => headingCb({ trueHeading: -1, magHeading: 200 }));
        expect(result.current.heading).toBe(200);
    });

    it('refreshWindSetsWindOnSuccess', async () => {
        mockFetchWind.mockResolvedValue({ directionFrom: 270, speedMph: 12 });

        const { result } = renderHook(() => useWind());

        await act(async () => { await result.current.refreshWind(); });

        expect(mockFetchWind).toHaveBeenCalledWith(52.5, 13.4);
        expect(result.current.wind).toEqual({ directionFrom: 270, speedMph: 12 });
        expect(result.current.locationIssue).toBeNull();
    });

    it('keepsPreviousWindWhenFetchFails', async () => {
        mockFetchWind.mockResolvedValueOnce({ directionFrom: 270, speedMph: 12 });

        const { result } = renderHook(() => useWind());
        await act(async () => { await result.current.refreshWind(); });
        expect(result.current.wind).toEqual({ directionFrom: 270, speedMph: 12 });
        expect(result.current.locationIssue).toBeNull();

        mockFetchWind.mockRejectedValueOnce(new Error('offline'));
        await act(async () => { await result.current.refreshWind(); });

        // unchanged — previous value retained
        expect(result.current.wind).toEqual({ directionFrom: 270, speedMph: 12 });
        expect(result.current.locationIssue).toBeNull();
    });

    it('keepsPreviousWindWhenLocationFails', async () => {
        mockFetchWind.mockResolvedValueOnce({ directionFrom: 90, speedMph: 8 });

        const { result } = renderHook(() => useWind());
        await act(async () => { await result.current.refreshWind(); });
        expect(result.current.wind).toEqual({ directionFrom: 90, speedMph: 8 });

        mockGetPosition.mockRejectedValueOnce(new Error('no gps'));
        await act(async () => { await result.current.refreshWind(); });

        expect(result.current.wind).toEqual({ directionFrom: 90, speedMph: 8 });
        expect(result.current.locationIssue).toBeNull();
    });

    describe('dev diagnostics', () => {
        it('warnsWhenLocationPermissionNotGranted', async () => {
            mockRequestPermission.mockResolvedValue({ status: 'denied' });

            const { result } = renderHook(() => useWind());

            await waitFor(() => {
                expect(result.current.locationIssue).toBe('permissionDenied');
                expect(warnSpy).toHaveBeenCalledWith('[useWind]', expect.stringContaining('permission not granted'));
            });
        });

        it('logsWithoutWarningWhenRefreshWindFails', async () => {
            mockGetPosition.mockRejectedValueOnce(new Error('no gps fix'));

            const { result } = renderHook(() => useWind());
            await act(async () => { await result.current.refreshWind(); });

            // An expected no-GPS-fix case should not raise a warning toast in dev builds
            expect(warnSpy).not.toHaveBeenCalledWith('[useWind]', expect.stringContaining('could not refresh wind'), expect.anything());
            expect(logSpy).toHaveBeenCalledWith(
                '[useWind]',
                expect.stringContaining('could not refresh wind'),
                expect.any(Error)
            );
        });
    });

    describe('location services detection', () => {
        it('setsLocationIssueToServicesDisabledOnMount', async () => {
            mockHasServices.mockResolvedValue(false);

            const { result } = renderHook(() => useWind());

            await waitFor(() => {
                expect(result.current.locationIssue).toBe('servicesDisabled');
            });
            expect(mockRequestPermission).not.toHaveBeenCalled();
            expect(mockWatchHeading).not.toHaveBeenCalled();
        });

        it('setsLocationIssueToPermissionDenied', async () => {
            mockRequestPermission.mockResolvedValue({ status: 'denied' });

            const { result } = renderHook(() => useWind());

            await waitFor(() => {
                expect(result.current.locationIssue).toBe('permissionDenied');
            });
        });

        it('setsLocationIssueToServicesDisabledOnRefresh', async () => {
            mockFetchWind.mockResolvedValueOnce({ directionFrom: 270, speedMph: 12 });

            const { result } = renderHook(() => useWind());
            await act(async () => { await result.current.refreshWind(); });

            expect(result.current.wind).toEqual({ directionFrom: 270, speedMph: 12 });
            expect(result.current.locationIssue).toBeNull();

            mockHasServices.mockResolvedValue(false);
            await act(async () => { await result.current.refreshWind(); });

            expect(result.current.locationIssue).toBe('servicesDisabled');
            expect(result.current.wind).toEqual({ directionFrom: 270, speedMph: 12 });
            expect(mockGetPosition).not.toHaveBeenCalledTimes(2);
        });

        it('clearsLocationIssueAfterSuccessfulRefresh', async () => {
            mockHasServices.mockResolvedValueOnce(false);
            const { result } = renderHook(() => useWind());

            await waitFor(() => {
                expect(result.current.locationIssue).toBe('servicesDisabled');
            });

            mockHasServices.mockResolvedValueOnce(true);
            mockFetchWind.mockResolvedValueOnce({ directionFrom: 270, speedMph: 12 });

            await act(async () => { await result.current.refreshWind(); });

            expect(result.current.locationIssue).toBeNull();
            expect(result.current.wind).toEqual({ directionFrom: 270, speedMph: 12 });
        });
    });

    describe('useCompassHeading', () => {
        const headingFeed = () => {
            let headingCb: (h: { trueHeading: number; magHeading: number }) => void = () => {};
            mockWatchHeading.mockImplementation(async (cb: any) => {
                headingCb = cb;
                return { remove: jest.fn() };
            });
            return () => headingCb;
        };

        it('subscribesOnlyWhileEnabled', async () => {
            const { rerender } = renderHook(({ on }) => useCompassHeading(on), { initialProps: { on: false } });
            await act(async () => {});
            expect(mockWatchHeading).not.toHaveBeenCalled();

            rerender({ on: true });
            await waitFor(() => expect(mockWatchHeading).toHaveBeenCalledTimes(1));
        });

        it('ignoresHeadingChangesUnderFiveDegrees', async () => {
            const feed = headingFeed();
            const { result } = renderHook(() => useCompassHeading(true));
            await waitFor(() => expect(mockWatchHeading).toHaveBeenCalled());

            act(() => feed()({ trueHeading: 100, magHeading: 100 }));
            act(() => feed()({ trueHeading: 102, magHeading: 102 }));

            expect(result.current).toBe(100);
        });

        it('followsAHeadingChangeOfFiveDegreesOrMore', async () => {
            const feed = headingFeed();
            const { result } = renderHook(() => useCompassHeading(true));
            await waitFor(() => expect(mockWatchHeading).toHaveBeenCalled());

            act(() => feed()({ trueHeading: 100, magHeading: 100 }));
            act(() => feed()({ trueHeading: 105, magHeading: 105 }));

            expect(result.current).toBe(105);
        });

        it('treatsAHeadingNearNorthAsCloseAcrossTheWrap', async () => {
            const feed = headingFeed();
            const { result } = renderHook(() => useCompassHeading(true));
            await waitFor(() => expect(mockWatchHeading).toHaveBeenCalled());

            // Start from 90 so the move to 358 is a real change; 358 to 2 is only 4 degrees across north
            act(() => feed()({ trueHeading: 90, magHeading: 90 }));
            act(() => feed()({ trueHeading: 358, magHeading: 358 }));
            act(() => feed()({ trueHeading: 2, magHeading: 2 }));
            expect(result.current).toBe(358);

            act(() => feed()({ trueHeading: 3, magHeading: 3 }));
            expect(result.current).toBe(3);
        });

        it('removesTheSubscriptionWhenDisabled', async () => {
            const remove = jest.fn();
            mockWatchHeading.mockResolvedValue({ remove });
            const { rerender } = renderHook(({ on }) => useCompassHeading(on), { initialProps: { on: true } });
            await waitFor(() => expect(mockWatchHeading).toHaveBeenCalled());

            rerender({ on: false });

            expect(remove).toHaveBeenCalled();
        });
    });
});
