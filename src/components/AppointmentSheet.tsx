import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LEAD_OPTIONS } from '../config';
import { S } from '../strings';
import { useColors } from '../theme';
import type { Appointment, ChallengeKind, Settings, ToneChoice } from '../types';
import { Chip, Glass, GlassButton } from './Glass';
import { KindsPicker, Label, ChipRow, ToneSelect } from './Pickers';
import { makeSheetStyles } from './sheetStyles';

interface Props {
  initial: Appointment | null;
  /** بداية اليوم المختار في التقويم */
  day: number;
  settings: Settings;
  onSave: (a: Appointment) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function defaultWhen(day: number): Date {
  const now = new Date();
  const d = new Date(day);
  if (d.toDateString() === now.toDateString()) {
    const t = new Date(now.getTime() + 3600_000);
    t.setMinutes(0, 0, 0);
    return t;
  }
  d.setHours(9, 0, 0, 0);
  return d;
}

export function AppointmentSheet({ initial, day, settings, onSave, onDelete, onClose }: Props) {
  const c = useColors();
  const st = useMemo(() => makeSheetStyles(c), [c]);
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [desc, setDesc] = useState(initial?.description ?? '');
  const [when, setWhen] = useState<Date>(() => (initial ? new Date(initial.at) : defaultWhen(day)));
  const [lead, setLead] = useState(initial?.leadMin ?? settings.defaultLead);
  const [kinds, setKinds] = useState<ChallengeKind[]>(initial?.challenges ?? settings.defaultChallenges);
  const [tone, setTone] = useState<ToneChoice>(initial?.tone ?? 'global');
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!initial;

  const save = () => {
    if (!title.trim()) return setError(S.titleError);
    if (kinds.length === 0) return setError(S.kindsError);
    if (!isEdit && when.getTime() <= Date.now()) return setError(S.pastError);
    onSave({
      id: initial?.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      description: desc.trim(),
      at: when.getTime(),
      leadMin: lead,
      challenges: kinds,
      tone,
      doneAt: initial?.doneAt && when.getTime() === initial.at ? initial.doneAt : null,
      alarmId: initial?.alarmId,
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
            <Text style={st.heading}>{isEdit ? S.editAppointment : S.addAppointment}</Text>

            <Label>{S.titleLabel}</Label>
            <Glass style={st.inputWrap}>
              <TextInput value={title} onChangeText={(t) => { setTitle(t); setError(null); }} placeholder={S.titlePlaceholder} placeholderTextColor={c.textFaint} style={st.input} maxLength={60} />
            </Glass>

            <Label>{S.descLabel}</Label>
            <Glass style={st.inputWrap}>
              <TextInput value={desc} onChangeText={setDesc} placeholder={S.descPlaceholder} placeholderTextColor={c.textFaint} style={[st.input, { minHeight: 70 }]} multiline maxLength={200} />
            </Glass>

            <Label>{S.whenLabel}</Label>
            <View style={st.pickerRow}>
              <DateTimePicker value={when} mode="datetime" display="compact" themeVariant={c.isDark ? 'dark' : 'light'} onChange={(_, d) => { if (d) { setWhen(d); setError(null); } }} />
            </View>

            <Label>{S.leadLabel}</Label>
            <ChipRow>
              {LEAD_OPTIONS.map((m) => <Chip key={m} label={m === 0 ? S.none : `${m} ${S.minutes}`} active={lead === m} onPress={() => setLead(m)} />)}
            </ChipRow>

            <Label>{S.challengeLabel}</Label>
            <KindsPicker value={kinds} onChange={(k) => { setKinds(k); setError(null); }} />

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
