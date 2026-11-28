import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DAY_OPTIONS } from '../alarms';
import { playTone } from '../sound';
import { S } from '../strings';
import { useColors } from '../theme';
import { TONE_IDS } from '../toneNames';
import { ALL_KINDS, type ChallengeKind, type ToneChoice, type ToneId, type ToneLevel } from '../types';
import { Chip, Glass } from './Glass';

export function Label({ children }: { children: React.ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.textDim, fontSize: 14, fontWeight: '600', marginTop: 18, marginBottom: 8 }}>{children}</Text>;
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>;
}

interface ToneSelectProps {
  value: ToneChoice;
  onChange: (v: ToneChoice) => void;
  level: ToneLevel;
  globalTone: ToneId;
  allowGlobal: boolean;
}

export function ToneSelect({ value, onChange, level, globalTone, allowGlobal }: ToneSelectProps) {
  const choose = (v: ToneChoice) => {
    onChange(v);
    playTone(v === 'global' ? globalTone : v, level, { ms: 2500 });
  };
  return (
    <ChipRow>
      {allowGlobal ? <Chip label={S.toneGlobal} active={value === 'global'} onPress={() => choose('global')} /> : null}
      {TONE_IDS.map((t) => (
        <Chip key={t} label={S.tones[t]} active={value === t} onPress={() => choose(t)} />
      ))}
    </ChipRow>
  );
}

export function KindsPicker({ value, onChange }: { value: ChallengeKind[]; onChange: (v: ChallengeKind[]) => void }) {
  const toggle = (k: ChallengeKind) =>
    onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return (
    <ChipRow>
      {ALL_KINDS.map((k) => (
        <Chip key={k} label={S.kinds[k]} active={value.includes(k)} onPress={() => toggle(k)} />
      ))}
    </ChipRow>
  );
}

export function DaysPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const toggle = (iso: number) =>
    onChange(value.includes(iso) ? value.filter((x) => x !== iso) : [...value, iso].sort());
  return (
    <ChipRow>
      {DAY_OPTIONS.map((d) => (
        <Chip key={d.iso} label={d.label} active={value.includes(d.iso)} onPress={() => toggle(d.iso)} />
      ))}
    </ChipRow>
  );
}

interface StepperProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}

export function Stepper({ value, min, max, step = 1, suffix, onChange }: StepperProps) {
  const c = useColors();
  const s = useMemo(() => StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, direction: 'ltr' },
    btn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    sign: { fontSize: 24, fontWeight: '600' },
    val: { minWidth: 70, textAlign: 'center', fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  }), []);
  return (
    <View style={s.row}>
      <Pressable onPress={() => onChange(Math.max(min, value - step))}>
        <Glass interactive style={s.btn}><Text style={[s.sign, { color: c.text }]}>−</Text></Glass>
      </Pressable>
      <Text style={[s.val, { color: c.text }]}>{value}{suffix ? ` ${suffix}` : ''}</Text>
      <Pressable onPress={() => onChange(Math.min(max, value + step))}>
        <Glass interactive style={s.btn}><Text style={[s.sign, { color: c.text }]}>+</Text></Glass>
      </Pressable>
    </View>
  );
}
