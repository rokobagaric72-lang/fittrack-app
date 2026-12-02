import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FloatingTabBar } from '@/components/FloatingTabBar';

export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <FloatingTabBar {...props} />}>
      <Tabs.Screen name="home" options={{ title: t('tabs.home'), tabBarButtonTestID: 'tab-home' }} />
      <Tabs.Screen name="journey" options={{ title: t('tabs.journey'), tabBarButtonTestID: 'tab-journey' }} />
      <Tabs.Screen name="ask" options={{ title: t('tabs.ask'), tabBarButtonTestID: 'tab-ask' }} />
      <Tabs.Screen name="explore" options={{ title: t('tabs.explore'), tabBarButtonTestID: 'tab-explore' }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarButtonTestID: 'tab-profile' }} />
    </Tabs>
  );
}
