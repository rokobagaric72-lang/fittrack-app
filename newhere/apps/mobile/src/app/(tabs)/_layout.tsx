import { Tabs } from 'expo-router';
import { Compass, Home, Map, MessageCircle, UserRound, type LucideIcon } from 'lucide-react-native';
import type { ColorValue } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';

const icon =
  (Icon: LucideIcon) =>
  ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Icon size={24} color={typeof color === 'string' ? color : undefined} strokeWidth={focused ? 2.4 : 1.8} />
  );

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, minHeight: 60 },
        tabBarLabelStyle: { fontFamily: 'Inter_500Medium', fontSize: 12 },
        tabBarAllowFontScaling: true,
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('tabs.home'), tabBarIcon: icon(Home), tabBarButtonTestID: 'tab-home' }} />
      <Tabs.Screen name="journey" options={{ title: t('tabs.journey'), tabBarIcon: icon(Map), tabBarButtonTestID: 'tab-journey' }} />
      <Tabs.Screen name="ask" options={{ title: t('tabs.ask'), tabBarIcon: icon(MessageCircle), tabBarButtonTestID: 'tab-ask' }} />
      <Tabs.Screen name="explore" options={{ title: t('tabs.explore'), tabBarIcon: icon(Compass), tabBarButtonTestID: 'tab-explore' }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: icon(UserRound), tabBarButtonTestID: 'tab-profile' }} />
    </Tabs>
  );
}
