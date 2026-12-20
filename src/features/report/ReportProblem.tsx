import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { haptic } from '../../utils/haptics';
import { themedStyles } from '../../theme/themed';
import { submitReport, type ReportInput } from './report-service';

const REASONS = [
  'Video won\'t load',
  'Keeps buffering',
  'Wrong video',
  'No subtitles',
  'No sound',
  'Other',
];

type Props = {
  context: Omit<ReportInput, 'reason' | 'message'>;
};

/** A small "Something wrong?" row that opens a report sheet. */
export function ReportProblem({ context }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REASONS[0]);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'limited' | 'failed'>('idle');

  const close = () => {
    setOpen(false);
    setTimeout(() => {
      setState('idle');
      setMessage('');
      setReason(REASONS[0]);
    }, 250);
  };

  const send = async () => {
    if (state === 'sending') return;
    setState('sending');
    const result = await submitReport({ ...context, reason, message: message.trim() });
    if (result === 'sent') haptic.success();
    setState(result);
  };

  return (
    <>
      <Pressable
        onPress={() => { haptic.tap(); setOpen(true); }}
        style={styles.row}
        accessibilityRole="button"
        accessibilityLabel="Report a problem"
      >
        <Ionicons name="flag-outline" size={16} color={colors.text.secondary} />
        <Text style={styles.rowText}>Something wrong? Report a problem</Text>
        <Ionicons name="chevron-forward" size={15} color={colors.text.faint} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.backdrop} onPress={close}>
            <Pressable style={styles.sheet} onPress={() => {}}>
              <View style={styles.grabber} />
              {state === 'sent' ? (
                <View style={styles.done}>
                  <Ionicons name="checkmark-circle" size={40} color={colors.accent.primary} />
                  <Text style={styles.doneTitle}>Thanks, we got it</Text>
                  <Text style={styles.doneText}>We'll look into {context.title} on {context.server}.</Text>
                  <Pressable onPress={close} style={styles.primary} accessibilityRole="button">
                    <Text style={styles.primaryText}>Done</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <Text style={styles.title}>Report a problem</Text>
                  <Text style={styles.sub} numberOfLines={2}>
                    {context.title}{context.subtitle ? ` · ${context.subtitle}` : ''} · {context.server}
                  </Text>
                  <View style={styles.chips}>
                    {REASONS.map((item) => {
                      const active = reason === item;
                      return (
                        <Pressable
                          key={item}
                          onPress={() => setReason(item)}
                          style={[styles.chip, active && styles.chipActive]}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <TextInput
                    style={styles.input}
                    value={message}
                    onChangeText={setMessage}
                    placeholder="Anything else? (optional)"
                    placeholderTextColor={colors.text.faint}
                    multiline
                    maxLength={500}
                    selectionColor={colors.accent.primary}
                  />
                  {state === 'failed' ? <Text style={styles.error}>Couldn't send. Check your connection and try again.</Text> : null}
                  {state === 'limited' ? <Text style={styles.error}>You've sent a few reports already. Please try again later.</Text> : null}
                  <Pressable
                    onPress={() => void send()}
                    style={[styles.primary, state === 'sending' && styles.primaryBusy]}
                    accessibilityRole="button"
                  >
                    <Text style={styles.primaryText}>{state === 'sending' ? 'Sending…' : 'Send report'}</Text>
                  </Pressable>
                </>
              )}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.bg.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.subtle,
  },
  rowText: { flex: 1, color: colors.text.secondary, fontSize: 13, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg.raised,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingBottom: 26,
    paddingTop: 10,
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border.medium,
    marginBottom: 14,
  },
  title: { color: colors.text.primary, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 },
  sub: { color: colors.text.faint, fontSize: 12, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.medium,
  },
  chipActive: { backgroundColor: colors.accent.muted, borderColor: colors.accent.border },
  chipText: { color: colors.text.secondary, fontSize: 12.5, fontWeight: '600' },
  chipTextActive: { color: colors.accent.primary },
  input: {
    marginTop: 14,
    minHeight: 72,
    maxHeight: 130,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text.primary,
    fontSize: 14,
    textAlignVertical: 'top',
    backgroundColor: colors.bg.input,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.subtle,
  },
  error: { color: colors.status.danger, fontSize: 12, marginTop: 10 },
  primary: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: colors.accent.primary,
  },
  primaryBusy: { opacity: 0.6 },
  primaryText: { color: colors.bg.base, fontSize: 14, fontWeight: '800' },
  done: { alignItems: 'center', paddingVertical: 10 },
  doneTitle: { color: colors.text.primary, fontSize: 18, fontWeight: '800', marginTop: 10 },
  doneText: { color: colors.text.secondary, fontSize: 13, marginTop: 6, textAlign: 'center' },
}));
