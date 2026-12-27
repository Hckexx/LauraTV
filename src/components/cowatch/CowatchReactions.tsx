import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { cowatchSocket } from '../../services/cowatch/socket';
import { colors, withAlpha } from '../../theme/colors';

const EMOJIS = ['😂', '😮', '😢', '❤️', '🔥', '👏'];

type Pop = { id: string; emoji: string; name: string };

type Props = {
  participants: { id: string; name: string; ready?: boolean }[];
  myParticipantId: string;
};

/** Quick emoji reactions and an "I'm ready" check for the room. The server already supports both. */
export default function CowatchReactions({ participants, myParticipantId }: Props) {
  const [pops, setPops] = useState<Pop[]>([]);
  const [problem, setProblem] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const me = participants.find((p) => p.id === myParticipantId);
  const readyCount = participants.filter((p) => p.ready).length;

  useEffect(() => {
    const onReaction = (r: { id: string; emoji: string; senderName?: string }) => {
      setPops((prev) => [...prev.slice(-5), { id: r.id, emoji: r.emoji, name: r.senderName ?? '' }]);
      const t = setTimeout(() => setPops((prev) => prev.filter((p) => p.id !== r.id)), 2600);
      timers.current.push(t);
    };
    cowatchSocket.on('reaction', onReaction);
    return () => {
      cowatchSocket.off('reaction', onReaction);
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  // Shows why a tap did nothing, instead of failing silently.
  const emitChecked = (event: string, payload: object) => {
    let answered = false;
    const t = setTimeout(() => {
      if (!answered) setProblem('No answer from the room server. It may be waking up or not updated yet.');
    }, 5000);
    timers.current.push(t);
    cowatchSocket.emit(event, payload, (res?: { ok?: boolean; error?: { message?: string } }) => {
      answered = true;
      if (res && res.ok === false) {
        setProblem(res.error?.message ?? 'That did not work.');
        timers.current.push(setTimeout(() => setProblem(''), 3500));
      } else setProblem('');
    });
  };
  const send = (emoji: string) => emitChecked('reaction:send', { emoji });
  const toggleReady = () => emitChecked('ready:set', { ready: !me?.ready });

  return (
    <View style={styles.wrap}>
      {pops.length > 0 ? (
        <View style={styles.pops} pointerEvents="none">
          {pops.map((p) => (
            <View key={p.id} style={styles.pop}>
              <Text style={styles.popEmoji}>{p.emoji}</Text>
              {p.name ? <Text style={styles.popName} numberOfLines={1}>{p.name}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}
      {problem ? <Text style={styles.problem}>{problem}</Text> : null}
      <View style={styles.row}>
        {EMOJIS.map((e) => (
          <TouchableOpacity key={e} onPress={() => send(e)} style={styles.emojiBtn} accessibilityLabel={`React ${e}`}>
            <Text style={styles.emoji}>{e}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          onPress={toggleReady}
          accessibilityRole="button"
          accessibilityState={{ selected: !!me?.ready }}
          style={[styles.ready, me?.ready && styles.readyOn]}
        >
          <Text style={[styles.readyText, me?.ready && styles.readyTextOn]}>
            {me?.ready ? 'Ready ✓' : 'Ready?'}
            {participants.length > 1 ? `  ${readyCount}/${participants.length}` : ''}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 12, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emojiBtn: { paddingHorizontal: 6, paddingVertical: 4 },
  emoji: { fontSize: 22 },
  ready: {
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: withAlpha(colors.accent.primary, 0.5),
  },
  readyOn: { backgroundColor: colors.accent.primary },
  readyText: { color: colors.accent.primary, fontSize: 12, fontWeight: '700' },
  readyTextOn: { color: colors.bg.base },
  problem: { color: colors.accent.primary, fontSize: 11, marginBottom: 4 },
  pops: { flexDirection: 'row', gap: 8, marginBottom: 6, flexWrap: 'wrap' },
  pop: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: withAlpha(colors.accent.primary, 0.12), borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  popEmoji: { fontSize: 18 },
  popName: { color: colors.accent.primary, fontSize: 11, maxWidth: 80 },
});
