import { Tabs } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { CityHeader } from '@/components/city-header';
import { colors, fonts } from '@/theme';

function Icon({ name, color }: { name: 'missions' | 'rewards' | 'crew'; color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
      {name === 'missions' && (
        <>
          <Circle cx={12} cy={12} r={9} />
          <Circle cx={12} cy={12} r={3} fill={color} />
        </>
      )}
      {name === 'rewards' && <Path d="M4 8h16l-1.5 12h-13zM8 8a4 4 0 0 1 8 0" />}
      {name === 'crew' && (
        <>
          <Circle cx={9} cy={8} r={3.5} />
          <Circle cx={17} cy={9} r={2.5} />
          <Path d="M3 20c0-3.5 3-6 6-6s6 2.5 6 6M15 14.5c3 0 6 2 6 5.5" />
        </>
      )}
    </Svg>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        header: () => <CityHeader />,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.pink,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.hud, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Missions', tabBarIcon: ({ color }) => <Icon name="missions" color={String(color)} /> }} />
      <Tabs.Screen name="rewards" options={{ title: 'Rewards', tabBarIcon: ({ color }) => <Icon name="rewards" color={String(color)} /> }} />
      <Tabs.Screen name="team" options={{ title: 'Crew', tabBarIcon: ({ color }) => <Icon name="crew" color={String(color)} /> }} />
    </Tabs>
  );
}
