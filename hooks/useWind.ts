import { useCallback, useEffect, useState } from 'react';
import { fetchWind, Wind } from '@/service/WeatherService';

// Dev-only diagnostic logging — silent in production builds.
const devWarn = (...args: unknown[]) => {
    if (__DEV__) {
        console.warn('[useWind]', ...args);
    }
};

// Dev-only, for expected conditions. console.log does not raise the dev warning toast.
const devLog = (...args: unknown[]) => {
    if (__DEV__) {
        console.log('[useWind]', ...args);
    }
};

let Location: typeof import('expo-location') | null = null;
try {
    // Guarded require: the native module may be unavailable (e.g. Expo Go), so the app must still load
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Location = require('expo-location');
} catch {
    // Native module not available (e.g. Expo Go without a dev build)
}

// Heading changes smaller than this are ignored, so a steady compass does not re-render the screen
const HEADING_THRESHOLD_DEGREES = 5;

// True when the heading has moved far enough to be worth showing, counting the short way round north
const headingMoved = (from: number, to: number) => {
    const difference = Math.abs(to - from) % 360;
    return Math.min(difference, 360 - difference) >= HEADING_THRESHOLD_DEGREES;
};

/**
 * The device compass heading (true heading, falling back to magnetic), subscribed only while `enabled`.
 * Callers that do not show the heading leave it disabled, so the compass does not re-render them.
 */
export const useCompassHeading = (enabled: boolean): number => {
    const [heading, setHeading] = useState(0);

    useEffect(() => {
        if (!enabled || !Location) return;
        let subscription: { remove: () => void } | null = null;
        let cancelled = false;

        (async () => {
            try {
                const watch = await Location.watchHeadingAsync((h) => {
                    const next = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
                    setHeading(previous => (headingMoved(previous, next) ? next : previous));
                });
                if (cancelled) {
                    watch.remove();
                } else {
                    subscription = watch;
                }
            } catch (e) {
                devWarn('failed to start compass heading watch:', e);
            }
        })();

        return () => {
            cancelled = true;
            subscription?.remove();
        };
    }, [enabled]);

    return heading;
};

/**
 * Provides local wind data for the wind indicator.
 * - The compass heading is only tracked when `trackHeading` is set (the Wind tool needs it).
 * - `refreshWind()` fetches the latest wind for the current GPS position.
 * - On any failure (permission denied, no GPS, offline, API down) the previous
 *   wind value is retained rather than cleared.
 * - Detects and reports specific location issues: services disabled vs permission denied.
 */
export const useWind = ({ trackHeading = false }: { trackHeading?: boolean } = {}) => {
    const [wind, setWind] = useState<Wind | null>(null);
    const [locationIssue, setLocationIssue] = useState<'servicesDisabled' | 'permissionDenied' | null>(null);
    const heading = useCompassHeading(trackHeading);

    useEffect(() => {
        (async () => {
            if (!Location) {
                devWarn('expo-location module unavailable — wind indicator disabled');
                return;
            }
            try {
                const servicesEnabled = await Location.hasServicesEnabledAsync();
                if (!servicesEnabled) {
                    devWarn('location services not enabled');
                    setLocationIssue('servicesDisabled');
                    return;
                }
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    devWarn(`location permission not granted (status: ${status}) — wind indicator hidden`);
                    setLocationIssue('permissionDenied');
                    return;
                }
                setLocationIssue(null);
            } catch (e) {
                devWarn('failed to check location permission:', e);
            }
        })();
    }, []);

    const refreshWind = useCallback(async () => {
        if (!Location) return;
        try {
            const servicesEnabled = await Location.hasServicesEnabledAsync();
            if (!servicesEnabled) {
                setLocationIssue('servicesDisabled');
                return;
            }
            const { status } = await Location.getForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLocationIssue('permissionDenied');
                return;
            }
            setLocationIssue(null);
            const position = await Location.getCurrentPositionAsync();
            const next = await fetchWind(position.coords.latitude, position.coords.longitude);
            setWind(next);
        } catch (e) {
            // keep the previous wind value until a fetch succeeds again
            devLog('could not refresh wind (no GPS fix, offline, or weather API error):', e);
        }
    }, []);

    return { wind, heading, refreshWind, locationIssue };
};
