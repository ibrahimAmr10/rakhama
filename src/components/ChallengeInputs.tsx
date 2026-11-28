import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Accelerometer, Pedometer } from 'expo-sensors';
import { S } from '../strings';
import { useColors } from '../theme';
import { Glass, GlassButton } from './Glass';

interface TextEntryProps {
  numeric: boolean;
  onSubmit: (v: string) => void;
}

export function TextEntry({ numeric, onSubmit }: TextEntryProps) {
  const c = useColors();
  const [value, setValue] = useState('');
  const go = () => { if (value.trim()) { onSubmit(value); setValue(''); } };
  return (
    <View style={{ gap: 16 }}>
      <Glass style={{ borderRadius: 24 }}>
        <TextInput
          value={value}
          onChangeText={setValue}
          keyboardType={numeric ? 'number-pad' : 'default'}
          autoCapitalize={numeric ? 'none' : 'characters'}
          autoCorrect={false}
          placeholder={S.answerPlaceholder}
          placeholderTextColor={c.textFaint}
          style={{ color: c.text, fontSize: 26, fontWeight: '700', textAlign: 'center', paddingVertical: 14, writingDirection: 'ltr' }}
          autoFocus
          onSubmitEditing={go}
        />
      </Glass>
      <GlassButton label={S.submit} onPress={go} primary />
    </View>
  );
}

export function ChoiceInput({ choices, onPick }: { choices: string[]; onPick: (i: number) => void }) {
  return (
    <View style={{ gap: 10 }}>
      {choices.map((ch, i) => <GlassButton key={`${i}-${ch}`} label={ch} onPress={() => onPick(i)} />)}
    </View>
  );
}

interface TilesProps {
  tiles: number[];
  onWrong: () => void;
  onDone: () => void;
}

/** اضغط الأرقام من الأصغر للأكبر. غلطة = محاولة بتروح. */
export function TilesInput({ tiles, onWrong, onDone }: TilesProps) {
  const c = useColors();
  const sorted = useMemo(() => [...tiles].sort((a, b) => a - b), [tiles]);
  const [taken, setTaken] = useState<number[]>([]);
  const tap = (n: number) => {
    if (n === sorted[taken.length]) {
      const next = [...taken, n];
      setTaken(next);
      if (next.length === sorted.length) onDone();
    } else {
      setTaken([]);
      onWrong();
    }
  };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', direction: 'ltr' }}>
      {tiles.map((n) => {
        const used = taken.includes(n);
        return (
          <Pressable key={n} disabled={used} onPress={() => tap(n)} style={{ opacity: used ? 0.3 : 1 }}>
            <Glass interactive tint={used ? c.accentTint : undefined} style={{ width: 76, height: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: c.text, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{n}</Text>
            </Glass>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ShakeTask({ target, onDone }: { target: number; onDone: () => void }) {
  const c = useColors();
  const [count, setCount] = useState(0);
  const fired = useRef(false);
  useEffect(() => {
    Accelerometer.setUpdateInterval(100);
    let last = 0;
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const mag = Math.sqrt(x * x + y * y + z * z);
      const t = Date.now();
      if (mag > 2.0 && t - last > 250) {
        last = t;
        setCount((n) => n + 1);
      }
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (count >= target && !fired.current) {
      fired.current = true;
      onDone();
    }
  }, [count, target, onDone]);
  return <BigCounter value={Math.max(0, target - count)} label={S.shakesLeft} color={c.text} faint={c.textDim} />;
}

export function StepsTask({ target, onDone, onUnavailable }: { target: number; onDone: () => void; onUnavailable: () => void }) {
  const c = useColors();
  const [steps, setSteps] = useState(0);
  const fired = useRef(false);
  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    let cancelled = false;
    (async () => {
      try {
        const perm = await Pedometer.requestPermissionsAsync();
        if (!perm.granted || cancelled) {
          if (!cancelled) onUnavailable();
          return;
        }
        sub = Pedometer.watchStepCount((r) => setSteps(r.steps));
      } catch {
        if (!cancelled) onUnavailable();
      }
    })();
    return () => { cancelled = true; sub?.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (steps >= target && !fired.current) {
      fired.current = true;
      onDone();
    }
  }, [steps, target, onDone]);
  return <BigCounter value={Math.max(0, target - steps)} label={S.stepsLeft} color={c.text} faint={c.textDim} />;
}

function BigCounter({ value, label, color, faint }: { value: number; label: string; color: string; faint: string }) {
  const s = StyleSheet.create({
    wrap: { alignItems: 'center', gap: 4, paddingVertical: 8 },
    num: { fontSize: 72, fontWeight: '900', fontVariant: ['tabular-nums'] },
    label: { fontSize: 16, fontWeight: '600' },
  });
  return (
    <View style={s.wrap}>
      <Text style={[s.num, { color }]}>{value}</Text>
      <Text style={[s.label, { color: faint }]}>{label}</Text>
    </View>
  );
}
