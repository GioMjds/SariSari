import { StyleSheet } from 'react-native';
import Reanimated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { SariLayer } from '../SariLayer';
import {
  SariArmHip,
  SariArmPresent,
  SariCheeks,
  SariEyesOpen,
  SariJar,
  SariLegs,
  SariLid,
  SariMouthOpenSmile,
  SariShadow,
} from '../sariParts';
import { useSariBreathStyles, useSariClock } from '../useSariMotion';

/**
 * Guide state: Sari presents what to do next with an open palm.
 * Loop (3.6 s): the arm lifts toward the target and offers it twice
 * (0.05-0.5), a small nod follows (0.55-0.65), blink (0.82-0.86).
 */
const CYCLE_MS = 3600;
/** Still pose: arm out, palm up, eyes open. */
const REST_POSE = 0.5;

const CLAMP = Extrapolation.CLAMP;

interface SariGuideProps {
  size: number;
  animate: boolean;
}

export function SariGuide({ size, animate }: SariGuideProps) {
  const unit = size / 200;
  const { cycle, breath } = useSariClock(animate, CYCLE_MS, REST_POSE);
  const { breathStyle, shadowStyle } = useSariBreathStyles(breath, unit);

  // Negative rotation lifts the viewer-right arm.
  const armStyle = useAnimatedStyle(() => ({
    transformOrigin: '71% 57%',
    transform: [
      {
        rotate: `${interpolate(
          cycle.value,
          [0, 0.05, 0.2, 0.3, 0.45, 0.5, 0.6],
          [0, -10, -4, -12, -4, -8, 0],
          CLAMP,
        )}deg`,
      },
    ],
  }));

  const nodStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(cycle.value, [0.55, 0.6, 0.65], [0, 1.5 * unit, 0], CLAMP),
      },
    ],
  }));

  const eyesStyle = useAnimatedStyle(() => ({
    transformOrigin: '50% 49%',
    transform: [{ scaleY: interpolate(cycle.value, [0.82, 0.84, 0.86], [1, 0.1, 1], CLAMP) }],
  }));

  return (
    <>
      <SariLayer style={shadowStyle}>
        <SariShadow />
      </SariLayer>
      <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, breathStyle]}>
        <SariLayer style={armStyle}>
          <SariArmPresent />
        </SariLayer>
        <SariLayer>
          <SariLegs />
          <SariArmHip side="left" />
        </SariLayer>
        <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, nodStyle]}>
          <SariLayer>
            <SariJar />
            <SariCheeks />
            <SariMouthOpenSmile />
          </SariLayer>
          <SariLayer style={eyesStyle}>
            <SariEyesOpen />
          </SariLayer>
          <SariLayer>
            <SariLid />
          </SariLayer>
        </Reanimated.View>
      </Reanimated.View>
    </>
  );
}
