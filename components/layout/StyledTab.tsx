import { getTabs, Tab } from '@/constants';
import {
  Home,
  Sales,
  Inventory,
  Customers,
  More,
  type TabIconProps,
} from '../elements';
import type { ComponentType } from 'react';
import { Href, usePathname, useRouter } from 'expo-router';
import { memo, useCallback, useMemo, useState, useEffect } from 'react';
import { Pressable, View, Keyboard, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '../elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  useReducedMotion,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useProductStockSummary } from '@/hooks/useProducts';
import { useCreditKPIs } from '@/hooks/useCredits';
import { GuideTarget } from '@/components/guides';

export const TAB_BAR_RAIL_HEIGHT = 64;

const TAB_BAR_MARGIN = 12;
const TAB_BAR_MIN_BOTTOM = 16;
const TAB_BAR_SIDE_GUTTER = 12;
const TAB_BAR_MAX_WIDTH = 480;

export function getTabBarFloatBottom(bottomInset: number): number {
  return Math.max(bottomInset + TAB_BAR_MARGIN, TAB_BAR_MIN_BOTTOM);
}

export function getTabBarBottomOffset(bottomInset: number): number {
  return TAB_BAR_RAIL_HEIGHT + getTabBarFloatBottom(bottomInset);
}

export function useTabBarBottomOffset(): number {
  const insets = useSafeAreaInsets();
  return getTabBarBottomOffset(insets.bottom);
}

const ACTIVE_COLOR = '#FFFFFF';
const INACTIVE_COLOR = '#D2CCC1'; // ink-200
const SHADOW_COLOR = '#150903'; // cinnamon-900

const TAB_ROOTS = {
  '/sales': '/(tabs)/sales/pos' as Href,
  '/inventory': '/(tabs)/inventory/products' as Href,
  '/customers': '/(tabs)/customers/all' as Href,
} satisfies Record<string, Href>;

const getHrefString = (href: Href): string =>
  typeof href === 'object' ? href.pathname : href;

interface TabButtonProps {
  tab: Tab;
  isFocused: boolean;
  badge?: number;
  badgeDescription?: string | undefined;
  hint: string;
  onPress: () => void;
}

const TAB_ICONS = {
  '/home': Home,
  '/sales': Sales,
  '/inventory': Inventory,
  '/customers': Customers,
  '/more': More,
} satisfies Record<string, ComponentType<TabIconProps>>;

const TabButton = memo(
  ({
    tab,
    isFocused,
    badge = 0,
    badgeDescription,
    hint,
    onPress,
  }: TabButtonProps) => {
    const scale = useSharedValue(1);
    const shouldReduceMotion = useReducedMotion();

    const handlePressIn = useCallback(() => {
      if (!shouldReduceMotion) {
        scale.value = withSpring(0.92, { damping: 16, stiffness: 350 });
      }
    }, [scale, shouldReduceMotion]);

    const handlePressOut = useCallback(() => {
      if (!shouldReduceMotion) {
        scale.value = withSpring(1, { damping: 16, stiffness: 350 });
      }
    }, [scale, shouldReduceMotion]);

    const pressStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const color = isFocused ? ACTIVE_COLOR : INACTIVE_COLOR;

    const hrefString = getHrefString(tab.href);
    const Icon = TAB_ICONS[hrefString as keyof typeof TAB_ICONS] ?? More;

    const badgeLabel = badge > 99 ? '99+' : String(badge);

    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={
          badge > 0 && badgeDescription
            ? `${tab.name}, ${badgeDescription}`
            : tab.name
        }
        accessibilityHint={hint}
        accessibilityState={{ selected: isFocused }}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        android_ripple={{ color: 'rgba(255,255,255,0.12)', borderless: false }}
        className="flex-1 items-center justify-center"
        style={{ height: TAB_BAR_RAIL_HEIGHT, minWidth: 48 }}
      >
        <View style={{ alignSelf: 'stretch', alignItems: 'center' }}>
          <Animated.View
            className={`items-center justify-center rounded-full ${
              isFocused ? 'bg-persimmon-500' : ''
            }`}
            style={[{ width: '100%', maxWidth: 56, height: 32 }, pressStyle]}
          >
            <Icon size={24} color={color} />
            {badge > 0 && (
              <View
                className="bg-semantic-danger border-cinnamon-900 items-center justify-center"
                style={{
                  position: 'absolute',
                  top: -6,
                  right: 2,
                  minWidth: 20,
                  height: 20,
                  paddingHorizontal: 4,
                  borderRadius: 10,
                  borderWidth: 2,
                }}
              >
                <StyledText
                  variant="extrabold"
                  className="text-white"
                  style={{ fontSize: 11, lineHeight: 14 }}
                  maxFontSizeMultiplier={1.2}
                >
                  {badgeLabel}
                </StyledText>
              </View>
            )}
          </Animated.View>
          <StyledText
            variant={isFocused ? 'extrabold' : 'medium'}
            style={{
              fontSize: 12,
              lineHeight: 16,
              marginTop: 4,
              paddingHorizontal: 2,
              color,
            }}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {tab.name}
          </StyledText>
        </View>
      </Pressable>
    );
  },
);

TabButton.displayName = 'TabButton';

export function isPathFocused(
  targetHref: string,
  currentPathname: string,
): boolean {
  const normalize = (p: string) => {
    let clean = p.replace(/^\/\(tabs\)/, '');
    if (!clean || clean === '/' || clean === '/index') {
      return '/home';
    }
    if (!clean.startsWith('/')) {
      clean = '/' + clean;
    }
    return clean;
  };

  const normCurrent = normalize(currentPathname);
  const normTarget = normalize(targetHref);

  return normCurrent === normTarget || normCurrent.startsWith(`${normTarget}/`);
}

export const StyledTab = memo(() => {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const shouldReduceMotion = useReducedMotion();

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSubscription = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useEffect(() => {
    const duration = shouldReduceMotion ? 0 : 200;
    translateY.value = withTiming(keyboardVisible ? 200 : 0, { duration });
    opacity.value = withTiming(keyboardVisible ? 0 : 1, { duration });
  }, [keyboardVisible, translateY, opacity, shouldReduceMotion]);

  const wrapperAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const visibleRoutes = useMemo<Tab[]>(() => getTabs(t).slice(0, 5), [t]);

  const isRouteFocused = useCallback(
    (hrefString: string) => isPathFocused(hrefString, pathname),
    [pathname],
  );

  const { data: stockSummary } = useProductStockSummary();
  const { data: creditKpis } = useCreditKPIs();

  const badges = useMemo<Record<string, number>>(
    () => ({
      '/inventory': stockSummary?.atOrBelowThreshold ?? 0,
      '/customers': creditKpis?.overdueCount ?? 0,
    }),
    [stockSummary?.atOrBelowThreshold, creditKpis?.overdueCount],
  );

  const badgeDescriptions = useMemo<Record<string, string>>(
    () => ({
      '/inventory': t('common:tabBadgeInventory', {
        count: badges['/inventory'],
      }),
      '/customers': t('common:dashboard.attention.overdue', {
        count: badges['/customers'],
      }),
    }),
    [t, badges],
  );

  const handlePress = useCallback(
    (href: Href) => {
      const hrefString = getHrefString(href);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (!isRouteFocused(hrefString)) {
        router.navigate(href);
        return;
      }
      const root = TAB_ROOTS[hrefString as keyof typeof TAB_ROOTS];
      if (root && !isPathFocused(getHrefString(root), pathname)) {
        router.navigate(root);
      }
    },
    [isRouteFocused, router, pathname],
  );

  const floatBottom = getTabBarFloatBottom(insets.bottom);

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          bottom: floatBottom,
          left: 0,
          right: 0,
          paddingLeft: Math.max(TAB_BAR_SIDE_GUTTER, insets.left),
          paddingRight: Math.max(TAB_BAR_SIDE_GUTTER, insets.right),
          alignItems: 'center',
          zIndex: 1000,
        },
        wrapperAnimatedStyle,
      ]}
      pointerEvents={keyboardVisible ? 'none' : 'box-none'}
      accessibilityElementsHidden={keyboardVisible}
      importantForAccessibility={
        keyboardVisible ? 'no-hide-descendants' : 'auto'
      }
    >
      <View
        accessibilityRole="tablist"
        className="bg-cinnamon-900 border border-cinnamon-800 rounded-card flex-row items-center"
        style={{
          width: '100%',
          maxWidth: TAB_BAR_MAX_WIDTH,
          paddingHorizontal: 4,
          overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
          shadowColor: SHADOW_COLOR,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.18,
          shadowRadius: 10,
          elevation: 6,
        }}
      >
        {visibleRoutes.map((tab: Tab) => {
          const hrefString = getHrefString(tab.href);
          const isFocused = isRouteFocused(hrefString);

          // Negative padding keeps adjacent tab spotlights from overlapping.
          return (
            <GuideTarget
              key={hrefString}
              id={`tab.${hrefString.replace(/^\//, '')}`}
              className="flex-1"
              padding={-4}
            >
              <TabButton
                tab={tab}
                isFocused={isFocused}
                badge={badges[hrefString] ?? 0}
                badgeDescription={badgeDescriptions[hrefString]}
                hint={t('common:tabHint', { name: tab.name })}
                onPress={() => handlePress(tab.href)}
              />
            </GuideTarget>
          );
        })}
      </View>
    </Animated.View>
  );
});

StyledTab.displayName = 'StyledTab';
