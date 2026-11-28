import { StyleSheet } from 'react-native';
import type { Colors } from '../theme';

export const makeSheetStyles = (c: Colors) =>
  StyleSheet.create({
    root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.overlay, justifyContent: 'flex-end' },
    kav: { justifyContent: 'flex-end', maxHeight: '92%' },
    sheet: { borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 20, paddingTop: 22 },
    heading: { color: c.text, fontSize: 24, fontWeight: '800', marginBottom: 6 },
    inputWrap: { borderRadius: 22 },
    input: { color: c.text, fontSize: 17, paddingHorizontal: 18, paddingVertical: 15 },
    pickerRow: { flexDirection: 'row', alignItems: 'center', direction: 'ltr', alignSelf: 'flex-start' },
    error: { color: c.bad, fontSize: 14, fontWeight: '700', marginTop: 14 },
    actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
    delete: { alignItems: 'center', paddingVertical: 16 },
    deleteText: { color: c.bad, fontSize: 16, fontWeight: '700' },
    switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 18 },
    hint: { color: c.textFaint, fontSize: 13, marginTop: 4 },
  });
