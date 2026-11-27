import React, { useMemo, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LEAD_OPTIONS } from '../config';
import { S } from '../strings';
import { colors } from '../theme';
import type { Appointment, ChallengeKind } from '../types';
import { Chip, Glass, GlassButton } from './Glass';

interface Props {
  initial: Appointment | null;
  /** بداية اليوم المختار في التقويم */
  day: number;
  onSave: (a: Appointment) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

const KINDS: ChallengeKind[] = ['math', 'binary', 'trivia', 'mix'];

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

export function AppointmentSheet({ initial, day, onSave, onDelete, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [when, setWhen] = useState<Date>(() => (initial ? new Date(initial.at) : defaultWhen(day)));
  const [lead, setLead] = useState(initial?.leadMin ?? 15);
  const [kind, setKind] = useState<ChallengeKind>(initial?.challenge ?? 'mix');
  const [error, setError] = useState<string | null>(null);
  const isEdit = useMemo(() => !!initial, [initial]);

  const save = () => {
    if (!title.trim()) return setError(S.titleError);
    if (!isEdit && when.getTime() <= Date.now()) return setError(S.pastError);
    onSave({
      id: initial?.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      at: when.getTime(),
      leadMin: lead,
      challenge: kind,
      doneAt: initial?.doneAt && when.getTime() === initial.at ? initial.doneAt : null,
    });
  };

  const confirmDelete = () => {
    if (!initial) return;
    Alert.alert(S.removeConfirmTitle, S.removeConfirmBody, [
      { text: S.cancel, style: 'cancel' },
      { text: S.remove, style: 'destructive', onPress: () => onDelete(initial.id) },
    ]);
  };

  return (
    <View style={styles.root}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav} pointerEvents="box-none">
        <Glass style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.heading}>{isEdit ? S.editAppointment : S.addAppointment}</Text>

            <Text style={styles.label}>{S.titleLabel}</Text>
            <Glass style={styles.inputWrap}>
              <TextInput
                value={title}
                onChangeText={(t) => { setTitle(t); setError(null); }}
                placeholder={S.titlePlaceholder}
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                maxLength={60}
              />
            </Glass>

            <Text style={styles.label}>{S.whenLabel}</Text>
            <View style={styles.pickerRow}>
              <DateTimePicker
                value={when}
                mode="datetime"
                display="compact"
                themeVariant="dark"
                onChange={(_, d) => { if (d) { setWhen(d); setError(null); } }}
              />
            </View>

            <Text style={styles.label}>{S.leadLabel}</Text>
            <View style={styles.chips}>
              {LEAD_OPTIONS.map((m) => (
                <Chip key={m} label={m === 0 ? S.none : `${m} ${S.minutes}`} active={lead === m} onPress={() => setLead(m)} />
              ))}
            </View>

            <Text style={styles.label}>{S.challengeLabel}</Text>
            <View style={styles.chips}>
              {KINDS.map((k) => (
                <Chip key={k} label={S.kinds[k]} active={kind === k} onPress={() => setKind(k)} />
              ))}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.actions}>
              <GlassButton label={S.save} onPress={save} tint="rgba(255,210,122,0.55)" style={{ flex: 1 }} />
              <GlassButton label={S.cancel} onPress={onClose} style={{ flex: 1 }} />
            </View>
            {isEdit ? (
              <Pressable onPress={confirmDelete} style={styles.delete}>
                <Text style={styles.deleteText}>{S.remove}</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </Glass>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,6,20,0.55)', justifyContent: 'flex-end' },
  kav: { justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 36, borderTopRightRadius: 36, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingHorizontal: 20, paddingTop: 22, maxHeight: '88%' },
  heading: { color: colors.text, fontSize: 24, fontWeight: '800', marginBottom: 6 },
  label: { color: colors.textDim, fontSize: 14, fontWeight: '600', marginTop: 18, marginBottom: 8 },
  inputWrap: { borderRadius: 22 },
  input: { color: colors.text, fontSize: 17, paddingHorizontal: 18, paddingVertical: 15 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', direction: 'ltr', alignSelf: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  error: { color: colors.bad, fontSize: 14, fontWeight: '700', marginTop: 14 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  delete: { alignItems: 'center', paddingVertical: 16 },
  deleteText: { color: colors.bad, fontSize: 16, fontWeight: '700' },
});
