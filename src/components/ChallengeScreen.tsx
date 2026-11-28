import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { Pedometer } from 'expo-sensors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isCorrect, makeQuestion, type Question } from '../challenges';
import { formatSpan } from '../dates';
import { holdNative } from '../nativeAlarm';
import { playTone, stopTone } from '../sound';
import { S } from '../strings';
import { useColors, type Colors } from '../theme';
import { resolveTone } from '../toneNames';
import type { Appointment, Settings } from '../types';
import { Background } from './Background';
import { ChoiceInput, ShakeTask, StepsTask, TextEntry, TilesInput } from './ChallengeInputs';
import { Glass, GlassButton } from './Glass';

interface Props {
  appt: Appointment;
  now: number;
  settings: Settings;
  onSolved: () => void;
}

export function ChallengeScreen({ appt, now, settings, onSolved }: Props) {
  const c = useColors();
  const st = useMemo(() => makeStyles(c), [c]);
  const insets = useSafeAreaInsets();
  useKeepAwake();

  const used = useRef(new Set<string>());
  const stepsOk = useRef(false);
  const [q, setQ] = useState<Question>(() => makeQuestion(appt.challenges, used.current, { stepsAvailable: false }));
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(settings.maxAttempts);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'ok' | 'bad' | null>(null);
  const [revealed, setRevealed] = useState(true);

  const solved = correct >= settings.requiredCorrect;
  const locked = lockedUntil !== null && now < lockedUntil;
  const tone = resolveTone(appt.tone, settings);

  useEffect(() => {
    Pedometer.isAvailableAsync().then((ok) => { stepsOk.current = ok; }).catch(() => undefined);
  }, []);

  // رنّة جوه التطبيق وقت الأسئلة (بتقف أول ما تحل المطلوب)
  useEffect(() => {
    if (!settings.inAppRing || solved) return;
    playTone(tone, settings.toneLevel, { loop: true });
    return () => stopTone();
  }, [settings.inAppRing, settings.toneLevel, tone, solved]);

  // بنسكّت رنة النظام لثواني ونجدد. لو التطبيق اتقفل أو علّق، الرنة ترجع لوحدها.
  useEffect(() => {
    if (solved) return;
    holdNative(appt.id);
    const t = setInterval(() => holdNative(appt.id), 20000);
    return () => clearInterval(t);
  }, [appt.id, solved]);

  useEffect(() => {
    if (solved) return;
    const t = setInterval(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning), 4000);
    return () => clearInterval(t);
  }, [solved]);

  // سؤال الذاكرة: الأرقام بتظهر ثواني وبعدها تختفي
  useEffect(() => {
    if (q.kind !== 'memory') return;
    setRevealed(true);
    const t = setTimeout(() => setRevealed(false), q.hideAfterMs ?? 3000);
    return () => clearTimeout(t);
  }, [q]);

  const nextQuestion = useCallback(() => {
    setQ(makeQuestion(appt.challenges, used.current, { stepsAvailable: stepsOk.current }));
  }, [appt.challenges]);

  const onRight = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setFeedback('ok');
    setCorrect((n) => n + 1);
    nextQuestion();
  }, [nextQuestion]);

  const onWrong = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setFeedback('bad');
    setAttempts((a) => {
      const left = a - 1;
      if (left <= 0) {
        setLockedUntil(Date.now() + settings.cooldownSec * 1000);
        return settings.maxAttempts;
      }
      return left;
    });
    nextQuestion();
  }, [nextQuestion, settings.cooldownSec, settings.maxAttempts]);

  const submit = (given: string | number) => (isCorrect(q, given) ? onRight() : onWrong());

  const stepsUnavailable = useCallback(() => {
    stepsOk.current = false;
    setQ(makeQuestion(appt.challenges, used.current, { stepsAvailable: false }));
  }, [appt.challenges]);

  const memoryHidden = q.kind === 'memory' && revealed;

  return (
    <View style={st.root}>
      <Background />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[st.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* الضغط المطوّل 8 ثواني على العنوان بيطلّعك لو فيه عطل. مش ظاهر في الواجهة عن قصد. */}
          <Pressable onLongPress={onSolved} delayLongPress={8000}>
            <Text style={st.heading}>{S.challengeTitle}</Text>
          </Pressable>
          <Text style={st.apptTitle} numberOfLines={2}>{appt.title}</Text>
          {appt.description ? <Text style={st.desc}>{appt.description}</Text> : null}
          <Text style={st.sub}>{S.challengeSub} {S.elapsed} {formatSpan(now - appt.at)}.</Text>

          <View style={st.status}>
            <Glass style={st.pill}>
              <Text style={st.pillText}>{S.correctLabel}: {Math.min(correct, settings.requiredCorrect)} / {settings.requiredCorrect}</Text>
            </Glass>
            <Glass style={st.pill}>
              <Text style={st.pillText}>{S.attemptsLabel}: {attempts} / {settings.maxAttempts}</Text>
            </Glass>
          </View>

          <Glass style={st.card}>
            {solved ? (
              <Text style={st.solved}>{S.solvedMsg}</Text>
            ) : locked ? (
              <Text style={st.locked}>
                {S.lockedMsg} {Math.ceil(((lockedUntil ?? 0) - now) / 1000)} {S.seconds}
              </Text>
            ) : (
              <>
                <Text style={st.prompt}>{q.prompt}</Text>
                {(q.kind === 'math' || q.kind === 'binary' || q.kind === 'typing') ? <Text style={st.expr}>{q.expr}</Text> : null}
                {q.kind === 'memory' && revealed ? <Text style={st.expr}>{q.expr}</Text> : null}
                {q.kind === 'memory' && !revealed ? <Text style={st.prompt}>{S.memoryAsk}</Text> : null}

                {q.input === 'number' && !memoryHidden ? <TextEntry key={q.kind + (q.kind === 'memory' ? q.expr : q.expr)} numeric onSubmit={submit} /> : null}
                {q.input === 'text' ? <TextEntry key={q.expr} numeric={false} onSubmit={submit} /> : null}
                {q.input === 'choice' ? <ChoiceInput key={q.prompt} choices={q.choices} onPick={submit} /> : null}
                {q.input === 'tiles' ? <TilesInput key={q.tiles.join('-')} tiles={q.tiles} onWrong={onWrong} onDone={onRight} /> : null}
                {q.input === 'shake' ? <ShakeTask target={q.target} onDone={onRight} /> : null}
                {q.input === 'steps' ? <StepsTask target={q.target} onDone={onRight} onUnavailable={stepsUnavailable} /> : null}
              </>
            )}
          </Glass>

          {feedback && !solved && !locked ? (
            <Text style={[st.feedback, { color: feedback === 'ok' ? c.ok : c.bad }]}>{feedback === 'ok' ? S.right : S.wrong}</Text>
          ) : null}

          <GlassButton label={S.stopAlarm} onPress={onSolved} primary disabled={!solved} style={{ marginTop: 8 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.gradient[0] },
    content: { paddingHorizontal: 22, gap: 10 },
    heading: { color: c.text, fontSize: 40, fontWeight: '900', letterSpacing: -0.5 },
    apptTitle: { color: c.accent, fontSize: 20, fontWeight: '700' },
    desc: { color: c.textDim, fontSize: 15, lineHeight: 22 },
    sub: { color: c.textDim, fontSize: 15, lineHeight: 22 },
    status: { flexDirection: 'row', gap: 10, marginTop: 4 },
    pill: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
    pillText: { color: c.text, fontSize: 14, fontWeight: '700' },
    card: { borderRadius: 34, padding: 22, marginTop: 10, gap: 16, minHeight: 170 },
    prompt: { color: c.textDim, fontSize: 17, fontWeight: '600' },
    expr: { color: c.text, fontSize: 44, fontWeight: '800', textAlign: 'center', writingDirection: 'ltr', fontVariant: ['tabular-nums'] },
    solved: { color: c.ok, fontSize: 22, fontWeight: '800', textAlign: 'center', paddingVertical: 24 },
    locked: { color: c.bad, fontSize: 22, fontWeight: '800', textAlign: 'center', paddingVertical: 24 },
    feedback: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  });
