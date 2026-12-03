import { createContext, useContext, useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type DerivedValue,
} from 'react-native-reanimated';

const BREATH_MS = 1700;

/**
 * Height in px an outer hop lifts Sari off the floor. Shadows read it to
 * stay on the floor and shrink while she is in the air. Null elsewhere.
 */
export const SariGroundLift = createContext<DerivedValue<number> | null>(null);

/** Shadow offset, width and opacity for the current outer lift. */
function groundShadow(lift: DerivedValue<number> | null, unit: number) {
  'worklet';
  const up = lift ? lift.value : 0;
  const t = interpolate(up, [0, 16 * unit], [0, 1], Extrapolation.CLAMP);
  return { up, shrink: 1 - 0.3 * t, fade: 1 - 0.4 * t };
}

/**
 * Shared clock for a Sari state. `cycle` loops 0..1 once per `cycleMs`;
 * `breath` ping-pongs 0..1 for idle breathing. When `animate` is false
 * both freeze: `cycle` at `restPose`, `breath` at 0.
 */
export function useSariClock(
  animate: boolean,
  cycleMs: number,
  restPose: number,
) {
  const cycle = useSharedValue(restPose);
  const breath = useSharedValue(0);

  useEffect(() => {
    if (!animate) {
      cancelAnimation(cycle);
      cancelAnimation(breath);
      cycle.value = restPose;
      breath.value = 0;
      return;
    }
    cycle.value = 0;
    cycle.value = withRepeat(
      withTiming(1, { duration: cycleMs, easing: Easing.linear }),
      -1,
      false,
    );
    breath.value = withRepeat(
      withTiming(1, { duration: BREATH_MS, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => {
      cancelAnimation(cycle);
      cancelAnimation(breath);
    };
  }, [animate, cycleMs, restPose, cycle, breath]);

  return { cycle, breath };
}

/** Breathing squash for the body and the matching shadow shrink. */
export function useSariBreathStyles(
  breath: ReturnType<typeof useSariClock>['breath'],
  unit: number,
) {
  const breathStyle = useAnimatedStyle(() => ({
    transformOrigin: '50% 90%',
    transform: [
      { translateY: interpolate(breath.value, [0, 1], [0, -2.5 * unit]) },
      { scaleX: interpolate(breath.value, [0, 1], [1, 0.99]) },
      { scaleY: interpolate(breath.value, [0, 1], [1, 1.025]) },
    ],
  }));

  const lift = useContext(SariGroundLift);
  const shadowStyle = useAnimatedStyle(() => {
    const ground = groundShadow(lift, unit);
    return {
      opacity: ground.fade,
      transformOrigin: [100 * unit, 185 * unit, 0],
      transform: [
        { translateY: ground.up },
        {
          scaleX:
            interpolate(breath.value, [0, 1], [1, 0.93]) * ground.shrink,
        },
      ],
    };
  });

  return { breathStyle, shadowStyle };
}

/**
 * Hop keyframes on the cycle: crouch (0.04-0.12), airborne (0.2),
 * land squash (0.28), settle (0.34-0.42).
 */
export const SARI_HOP_T = [0.04, 0.12, 0.2, 0.28, 0.34, 0.42];
/** Height off the floor at each hop key, in viewBox units (up is positive). */
export const SARI_HOP_LIFT = [0, -2, 16, 0, -1, 0];
export const SARI_HOP_SCALE_X = [1, 1.06, 0.96, 1.07, 0.99, 1];
export const SARI_HOP_SCALE_Y = [1, 0.9, 1.06, 0.9, 1.03, 1];

/** Squash-and-stretch hop for the body, plus the shadow shrinking while airborne. */
export function useSariHopStyles(
  cycle: ReturnType<typeof useSariClock>['cycle'],
  unit: number,
) {
  const rise = SARI_HOP_LIFT.map((v) => -v * unit);
  const hopStyle = useAnimatedStyle(() => ({
    transformOrigin: [100 * unit, 185 * unit, 0],
    transform: [
      {
        translateY: interpolate(
          cycle.value,
          SARI_HOP_T,
          rise,
          Extrapolation.CLAMP,
        ),
      },
      {
        scaleX: interpolate(
          cycle.value,
          SARI_HOP_T,
          SARI_HOP_SCALE_X,
          Extrapolation.CLAMP,
        ),
      },
      {
        scaleY: interpolate(
          cycle.value,
          SARI_HOP_T,
          SARI_HOP_SCALE_Y,
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const lift = useContext(SariGroundLift);
  const hopShadowStyle = useAnimatedStyle(() => {
    const ground = groundShadow(lift, unit);
    return {
      transformOrigin: [100 * unit, 185 * unit, 0],
      opacity:
        interpolate(
          cycle.value,
          SARI_HOP_T,
          [1, 1, 0.6, 1, 1, 1],
          Extrapolation.CLAMP,
        ) * ground.fade,
      transform: [
        { translateY: ground.up },
        {
          scaleX:
            interpolate(
              cycle.value,
              SARI_HOP_T,
              [1, 1.06, 0.7, 1.08, 1, 1],
              Extrapolation.CLAMP,
            ) * ground.shrink,
        },
      ],
    };
  });

  return { hopStyle, hopShadowStyle };
}
