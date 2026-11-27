import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SOLVE_STREAK } from '../config';
import { isCorrect, makeQuestion, type Question } from '../challenges';
import { formatSpan } from '../dates';
import { S } from '../strings';
import { colors } from '../theme';
import type { Appointment } from '../types';
import { Background } from './Background';
import { Glass, GlassButton } from './Glass';

interface Props {
  appt: Appointment;
  now: number;
  onSolved: () => void;
}

export function ChallengeScreen({ appt, now, onSolved }: Props) {
  const insets = useSafeAreaInsets();
  const used = useRef(new Set<string>());
  const [q, setQ] = useState<Question>(() => makeQuestion(appt.challenge, used.current));
  const [streak, setStreak] = useState(0);
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<'ok' | 'bad' | null>(null);

  // اهتزاز متكرر طول ما الشاشة مفتوحة
  useEffect(() => {
    const t = setInterval(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }, 4000);
    return () => clearInterval(t);
  }, []);

  const submit = (given: string | number) => {
    if (typeof given === 'string' && given.trim() === '') return;
    if (isCorrect(q, given)) {
      const next = streak + 1;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (next >= SOLVE_STREAK) {
        onSolved();
        return;
      }
      setStreak(next);
      setFeedback('ok');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setStreak(0);
      setFeedback('bad');
    }
    setValue('');
    setQ(makeQuestion(appt.challenge, used.current));
  };

  // الضغط المطوّل 8 ثواني على العنوان بيطلّعك لو فيه عطل. مش ظاهر في الواجهة عن قصد.
  return (
    <View style={styles.root}>
      <Background />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}
      >
        <Pressable onLongPress={onSolved} delayLongPress={8000}>
          <Text style={styles.heading}>{S.challengeTitle}</Text>
        </Pressable>
        <Text style={styles.apptTitle} numberOfLines={2}>{appt.title}</Text>
        <Text style={styles.sub}>
          {S.challengeSub} {S.elapsed} {formatSpan(now - appt.at)}.
        </Text>

        <Glass style={styles.card}>
          <Text style={styles.prompt}>{q.prompt}</Text>
          {q.input === 'number' && q.expr ? <Text style={styles.expr}>{q.expr}</Text> : null}

          {q.input === 'number' ? (
            <>
              <Glass style={styles.inputWrap}>
                <TextInput
                  value={value}
                  onChangeText={setValue}
                  keyboardType="number-pad"
                  placeholder={S.answerPlaceholder}
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                  autoFocus
                  onSubmitEditing={() => submit(value)}
                />
              </Glass>
              <GlassButton label={S.submit} onPress={() => submit(value)} tint="rgba(255,210,122,0.55)" />
            </>
          ) : (
            <View style={{ gap: 10 }}>
              {q.choices.map((c, i) => (
                <GlassButton key={`${q.prompt}-${c}`} label={c} onPress={() => submit(i)} />
              ))}
            </View>
          )}
        </Glass>

        <View style={styles.footer}>
          <View style={styles.dots}>
            {Array.from({ length: SOLVE_STREAK }).map((_, i) => (
              <View key={i} style={[styles.pip, i < streak && { backgroundColor: colors.gold }]} />
            ))}
          </View>
          <Text style={styles.streakText}>
            {streak} / {SOLVE_STREAK} {S.streakLabel}
          </Text>
          {feedback ? (
            <Text style={[styles.feedback, { color: feedback === 'ok' ? colors.ok : colors.bad }]}>
              {feedback === 'ok' ? S.right : S.wrong}
            </Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.night },
  content: { flex: 1, paddingHorizontal: 22, gap: 10 },
  heading: { color: colors.text, fontSize: 40, fontWeight: '900', letterSpacing: -0.5 },
  apptTitle: { color: colors.gold, fontSize: 20, fontWeight: '700' },
  sub: { color: colors.textDim, fontSize: 15, lineHeight: 22 },
  card: { borderRadius: 34, padding: 22, marginTop: 14, gap: 16 },
  prompt: { color: colors.textDim, fontSize: 17, fontWeight: '600' },
  expr: { color: colors.text, fontSize: 44, fontWeight: '800', textAlign: 'center', writingDirection: 'ltr', fontVariant: ['tabular-nums'] },
  inputWrap: { borderRadius: 24 },
  input: { color: colors.text, fontSize: 26, fontWeight: '700', textAlign: 'center', paddingVertical: 14, writingDirection: 'ltr' },
  footer: { marginTop: 8, gap: 8, alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 10 },
  pip: { width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.25)' },
  streakText: { color: colors.textDim, fontSize: 14 },
  feedback: { fontSize: 16, fontWeight: '800' },
});
