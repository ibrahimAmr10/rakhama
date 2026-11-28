import React, { useMemo } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStatus } from '../nativeAlarm';
import { LEAD_OPTIONS } from '../config';
import { playTone } from '../sound';
import { S } from '../strings';
import { ACCENTS, useColors } from '../theme';
import { LEVELS } from '../toneNames';
import type { ChallengeKind, Settings, ThemeId, ToneLevel } from '../types';
import { Chip, Glass, GlassButton } from './Glass';
import { ChipRow, KindsPicker, Label, Stepper, ToneSelect } from './Pickers';
import { makeSheetStyles } from './sheetStyles';

const THEME_IDS: ThemeId[] = ['dawn', 'black', 'white', 'neon'];

interface Props {
  settings: Settings;
  nativeStatus: NativeStatus;
  onChange: (patch: Partial<Settings>) => void;
  onRequestNative: () => void;
  onTest: () => void;
  onClose: () => void;
}

export function SettingsSheet({ settings, nativeStatus, onChange, onRequestNative, onTest, onClose }: Props) {
  const c = useColors();
  const st = useMemo(() => makeSheetStyles(c), [c]);
  const insets = useSafeAreaInsets();

  const Section = ({ children }: { children: string }) => (
    <Text style={{ color: c.accent, fontSize: 13, fontWeight: '800', marginTop: 26, letterSpacing: 0.3 }}>{children}</Text>
  );

  const setLevel = (l: ToneLevel) => {
    onChange({ toneLevel: l });
    playTone(settings.globalTone, l, { ms: 2500 });
  };

  return (
    <View style={st.root}>
      <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[st.kav, { maxHeight: '94%' }]}>
        <Glass style={[st.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={st.heading}>{S.settings}</Text>

            <Section>{S.secLook}</Section>
            <Label>{S.themeLabel}</Label>
            <ChipRow>
              {THEME_IDS.map((t) => <Chip key={t} label={S.themes[t]} active={settings.theme === t} onPress={() => onChange({ theme: t })} />)}
            </ChipRow>
            <Label>{S.accentLabel}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {ACCENTS.map((a) => (
                <Pressable key={a} onPress={() => onChange({ accent: a })}>
                  <View
                    style={{
                      width: 40, height: 40, borderRadius: 20, backgroundColor: a,
                      borderWidth: settings.accent === a ? 3 : 1,
                      borderColor: settings.accent === a ? c.text : c.line,
                    }}
                  />
                </Pressable>
              ))}
            </View>

            <Section>{S.secSound}</Section>
            <Label>{S.globalToneLabel}</Label>
            <ToneSelect
              value={settings.globalTone}
              onChange={(v) => { if (v !== 'global') onChange({ globalTone: v }); }}
              level={settings.toneLevel}
              globalTone={settings.globalTone}
              allowGlobal={false}
            />
            <Label>{S.levelLabel}</Label>
            <ChipRow>
              {LEVELS.map((l) => <Chip key={l} label={S.levels[l]} active={settings.toneLevel === l} onPress={() => setLevel(l)} />)}
            </ChipRow>
            <Text style={st.hint}>{S.levelNote}</Text>
            <View style={st.switchRow}>
              <Text style={{ color: c.text, fontSize: 16, fontWeight: '700', flex: 1 }}>{S.inAppRingLabel}</Text>
              <Switch value={settings.inAppRing} onValueChange={(v) => onChange({ inAppRing: v })} trackColor={{ true: c.accent }} />
            </View>

            <Section>{S.secAlarm}</Section>
            <View style={st.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{S.nativeLabel}</Text>
                <Text style={st.hint}>{S.nativeNote}</Text>
              </View>
              <Switch value={settings.nativeAlarm} onValueChange={(v) => onChange({ nativeAlarm: v })} trackColor={{ true: c.accent }} />
            </View>
            <Text style={[st.hint, { marginTop: 10 }]}>{S.nativeStatus}: {S.nativeStatusMap[nativeStatus]}</Text>
            {settings.nativeAlarm && nativeStatus === 'notDetermined' ? (
              <GlassButton label={S.askPermission} onPress={onRequestNative} style={{ marginTop: 10 }} />
            ) : null}
            {settings.nativeAlarm && nativeStatus === 'denied' ? (
              <GlassButton label={S.openSettings} onPress={() => Linking.openSettings()} style={{ marginTop: 10 }} />
            ) : null}
            <GlassButton label={S.testAlarm} onPress={onTest} primary style={{ marginTop: 14 }} />

            <Section>{S.secChallenge}</Section>
            <Label>{S.requiredLabel}</Label>
            <Stepper value={settings.requiredCorrect} min={1} max={5} onChange={(v) => onChange({ requiredCorrect: v })} />
            <Label>{S.attemptsSetting}</Label>
            <Stepper value={settings.maxAttempts} min={1} max={10} onChange={(v) => onChange({ maxAttempts: v })} />
            <Label>{S.cooldownLabel}</Label>
            <Stepper value={settings.cooldownSec} min={0} max={120} step={10} suffix={S.seconds} onChange={(v) => onChange({ cooldownSec: v })} />

            <Section>{S.secDefaults}</Section>
            <Label>{S.defaultLeadLabel}</Label>
            <ChipRow>
              {LEAD_OPTIONS.map((m) => <Chip key={m} label={m === 0 ? S.none : `${m} ${S.minutes}`} active={settings.defaultLead === m} onPress={() => onChange({ defaultLead: m })} />)}
            </ChipRow>
            <Label>{S.challengeLabel}</Label>
            <KindsPicker
              value={settings.defaultChallenges}
              onChange={(k: ChallengeKind[]) => { if (k.length) onChange({ defaultChallenges: k }); }}
            />

            <GlassButton label={S.close} onPress={onClose} primary style={{ marginTop: 28 }} />
          </ScrollView>
        </Glass>
      </KeyboardAvoidingView>
    </View>
  );
}
