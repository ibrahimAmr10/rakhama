import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nextOccurrence } from '../alarms';
import { S } from '../strings';
import { useColors } from '../theme';
import type { ChallengeKind, RegularAlarm, Settings, ToneChoice } from '../types';
import { Glass, GlassButton } from './Glass';
import { DaysPicker, KindsPicker, Label, ToneSelect } from './Pickers';
import { makeSheetStyles } from './sheetStyles';

interface Props {
  initial: RegularAlarm | null;
  settings: Settings;
  onSave: (a: RegularAlarm) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function AlarmSheet({ initial, settings, onSave, onDelete, onClose }: Props) {
  const c = useColors();
  const st = useMemo(() => makeSheetStyles(c), [c]);
  const insets = useSafeAreaInsets();
  const [label, setLabel] = useState(initial?.label ?? '');
  const [desc, setDesc] = useState(initial?.description ?? '');
  const [time, setTime] = useState<Date>(() => {
    const d = new Date();
    d.setSeconds(0, 0);
    if (initial) d.setHours(initial.hour, initial.minute);
    else d.setHours(7, 0);
    return d;
  });
  const [days, setDays] = useState<number[]>(initial?.days ?? [1, 2, 3, 4, 5, 6, 7]);
  const [gated, setGated] = useState(initial?.gated ?? true);
  const [kinds, setKinds] = useState<ChallengeKind[]>(initial?.challenges ?? settings.defaultChallenges);
  const [tone, setTone] = useState<ToneChoice>(initial?.tone ?? 'global');
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!initial;

  const save = () => {
    if (gated && kinds.length === 0) return setError(S.kindsError);
    const hour = time.getHours();
    const minute = time.getMinutes();
    onSave({
      id: initial?.id ?? `al${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      label: label.trim(),
      description: desc.trim(),
      hour,
      minute,
      days,
      enabled: true,
      tone,
      gated,
      challenges: kinds,
      onceAt: days.length === 0 ? nextOccurrence(hour, minute, Date.now()) : null,
    });
  };

  const confirmDelete = () => {
    if (!initial) return;
    Alert.alert(S.remove, S.removeConfirmBody, [
      { text: S.cancel, style: 'cancel' },
      { text: S.remove, style: 'destructive', onPress: () => onDelete(initial.id) },
    ]);
  };

  return (
    <View style={st.root}>
      <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.kav}>
        <Glass style={[st.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={st.heading}>{isEdit ? S.editAlarm : S.addAlarm}</Text>

            <Label>{S.timeLabel}</Label>
            <View style={st.pickerRow}>
              <DateTimePicker value={time} mode="time" display="compact" themeVariant={c.isDark ? 'dark' : 'light'} onChange={(_, d) => { if (d) setTime(d); }} />
            </View>

            <Label>{S.titleLabel}</Label>
            <Glass style={st.inputWrap}>
              <TextInput value={label} onChangeText={setLabel} placeholder={S.alarmLabelPlaceholder} placeholderTextColor={c.textFaint} style={st.input} maxLength={40} />
            </Glass>

            <Label>{S.descLabel}</Label>
            <Glass style={st.inputWrap}>
              <TextInput value={desc} onChangeText={setDesc} placeholder={S.descPlaceholder} placeholderTextColor={c.textFaint} style={[st.input, { minHeight: 70 }]} multiline maxLength={200} />
            </Glass>

            <Label>{S.daysLabel}</Label>
            <DaysPicker value={days} onChange={setDays} />
            <Text style={st.hint}>{S.onceHint}</Text>

            <View style={st.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{S.gatedLabel}</Text>
                <Text style={st.hint}>{S.gatedHint}</Text>
              </View>
              <Switch value={gated} onValueChange={setGated} trackColor={{ true: c.accent }} />
            </View>

            {gated ? (
              <>
                <Label>{S.challengeLabel}</Label>
                <KindsPicker value={kinds} onChange={(k) => { setKinds(k); setError(null); }} />
              </>
            ) : null}

            <Label>{S.toneLabel}</Label>
            <ToneSelect value={tone} onChange={setTone} level={settings.toneLevel} globalTone={settings.globalTone} allowGlobal />

            {error ? <Text style={st.error}>{error}</Text> : null}

            <View style={st.actions}>
              <GlassButton label={S.save} onPress={save} primary style={{ flex: 1 }} />
              <GlassButton label={S.cancel} onPress={onClose} style={{ flex: 1 }} />
            </View>
            {isEdit ? <Pressable onPress={confirmDelete} style={st.delete}><Text style={st.deleteText}>{S.remove}</Text></Pressable> : null}
          </ScrollView>
        </Glass>
      </KeyboardAvoidingView>
    </View>
  );
}
