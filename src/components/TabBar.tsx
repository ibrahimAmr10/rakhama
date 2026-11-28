import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '../strings';
import { useColors } from '../theme';
import { Glass } from './Glass';

export type TabId = 'alarms' | 'calendar' | 'all';
const TABS: TabId[] = ['alarms', 'calendar', 'all'];
const ICONS: Record<TabId, string> = { alarms: '⏰', calendar: '🗓', all: '☰' };

export function TabBar({ tab, onChange }: { tab: TabId; onChange: (t: TabId) => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => StyleSheet.create({
    wrap: { position: 'absolute', left: 16, right: 16 },
    bar: { borderRadius: 34, padding: 6, flexDirection: 'row', direction: 'ltr' },
    item: { flex: 1, height: 58, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
    icon: { fontSize: 20 },
    label: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  }), []);
  return (
    <View style={[s.wrap, { bottom: insets.bottom + 8 }]}>
      <Glass style={s.bar}>
        {TABS.map((t) => {
          const active = t === tab;
          return (
            <Pressable key={t} style={s.item} onPress={() => onChange(t)}>
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { borderRadius: 28, backgroundColor: active ? c.accentTint : 'transparent' },
                ]}
              />
              <Text style={s.icon}>{ICONS[t]}</Text>
              <Text style={[s.label, { color: c.text, opacity: active ? 1 : 0.7 }]}>{S.tabs[t]}</Text>
            </Pressable>
          );
        })}
      </Glass>
    </View>
  );
}
