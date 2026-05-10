import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { load, save, KEYS } from '../utils/storage';

type HabitCategory = '筋トレ' | '食事' | '睡眠' | '勉強' | 'その他';

interface Habit {
  id: string;
  name: string;
  category: HabitCategory;
  target?: string;
}

const CATEGORY_ICONS: Record<HabitCategory, string> = {
  筋トレ: '💪',
  食事: '🥗',
  睡眠: '😴',
  勉強: '📖',
  その他: '✅',
};

const CATEGORIES: HabitCategory[] = ['筋トレ', '食事', '睡眠', '勉強', 'その他'];

export default function HabitsScreen() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<Record<string, string[]>>({});
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<HabitCategory>('その他');
  const [newTarget, setNewTarget] = useState('');
  const [noteModal, setNoteModal] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const fetch = async () => {
      const h = await load<Habit[]>(KEYS.HABITS, []);
      const l = await load<Record<string, string[]>>(KEYS.HABIT_LOGS, {});
      setHabits(h);
      setLogs(l);
    };
    fetch();
  }, []);

  const todayDone = logs[today] ?? [];

  const toggleHabit = async (id: string) => {
    const updated = { ...logs };
    const todayList = updated[today] ?? [];
    if (todayList.includes(id)) {
      updated[today] = todayList.filter((x) => x !== id);
    } else {
      updated[today] = [...todayList, id];
    }
    setLogs(updated);
    await save(KEYS.HABIT_LOGS, updated);
  };

  const addHabit = async () => {
    if (!newName.trim()) return;
    const habit: Habit = {
      id: Date.now().toString(),
      name: newName.trim(),
      category: newCategory,
      target: newTarget.trim() || undefined,
    };
    const updated = [...habits, habit];
    setHabits(updated);
    await save(KEYS.HABITS, updated);
    setNewName('');
    setNewTarget('');
    setNewCategory('その他');
    setModalVisible(false);
  };

  const deleteHabit = async (id: string) => {
    Alert.alert('削除', 'この習慣を削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除', style: 'destructive', onPress: async () => {
          const updated = habits.filter((h) => h.id !== id);
          setHabits(updated);
          await save(KEYS.HABITS, updated);
        },
      },
    ]);
  };

  const byCategory = CATEGORIES.map((cat) => ({
    cat,
    items: habits.filter((h) => h.category === cat),
  })).filter((g) => g.items.length > 0);

  const progress = habits.length > 0 ? todayDone.length / habits.length : 0;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Progress */}
        <View style={styles.progressCard}>
          <Text style={styles.progressLabel}>今日の達成率</Text>
          <Text style={styles.progressValue}>{todayDone.length} / {habits.length}</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
        </View>

        {byCategory.map(({ cat, items }) => (
          <View key={cat} style={styles.section}>
            <Text style={styles.sectionTitle}>{CATEGORY_ICONS[cat]} {cat}</Text>
            {items.map((habit) => {
              const done = todayDone.includes(habit.id);
              return (
                <TouchableOpacity
                  key={habit.id}
                  style={[styles.habitRow, done && styles.habitDone]}
                  onPress={() => toggleHabit(habit.id)}
                  onLongPress={() => deleteHabit(habit.id)}
                >
                  <Ionicons
                    name={done ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={done ? Colors.success : Colors.border}
                  />
                  <View style={styles.habitInfo}>
                    <Text style={[styles.habitName, done && styles.habitNameDone]}>{habit.name}</Text>
                    {habit.target && <Text style={styles.habitTarget}>{habit.target}</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        {habits.length === 0 && (
          <Text style={styles.emptyText}>「+」ボタンから習慣を追加してください</Text>
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>習慣を追加</Text>

            <TextInput
              style={styles.input}
              placeholder="習慣名（例: 腕立て30回）"
              value={newName}
              onChangeText={setNewName}
            />
            <TextInput
              style={styles.input}
              placeholder="目標・メモ（任意）"
              value={newTarget}
              onChangeText={setNewTarget}
            />

            <Text style={styles.label}>カテゴリ</Text>
            <View style={styles.catRow}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.catBtn, newCategory === c && styles.catBtnActive]}
                  onPress={() => setNewCategory(c)}
                >
                  <Text style={[styles.catBtnText, newCategory === c && styles.catBtnTextActive]}>
                    {CATEGORY_ICONS[c]} {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addBtn} onPress={addHabit}>
                <Text style={styles.addText}>追加</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 100 },
  progressCard: {
    backgroundColor: Colors.card, borderRadius: 14, padding: 16, marginBottom: 20,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  progressLabel: { fontSize: 13, color: Colors.subtext, marginBottom: 4 },
  progressValue: { fontSize: 22, fontWeight: 'bold', color: Colors.text, marginBottom: 8 },
  progressBar: { height: 8, backgroundColor: Colors.border, borderRadius: 4 },
  progressFill: { height: 8, backgroundColor: Colors.success, borderRadius: 4 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  habitRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card,
    borderRadius: 10, padding: 12, marginBottom: 8,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  habitDone: { backgroundColor: '#F0FDF4' },
  habitInfo: { marginLeft: 12, flex: 1 },
  habitName: { fontSize: 15, color: Colors.text },
  habitNameDone: { color: Colors.success, textDecorationLine: 'line-through' },
  habitTarget: { fontSize: 12, color: Colors.subtext, marginTop: 2 },
  emptyText: { textAlign: 'center', color: Colors.subtext, marginTop: 40 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    shadowColor: Colors.primary, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 16 },
  input: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 10,
    padding: 12, marginBottom: 12, fontSize: 15,
  },
  label: { fontSize: 13, color: Colors.subtext, marginBottom: 8 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  catBtn: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: Colors.border,
  },
  catBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catBtnText: { fontSize: 13, color: Colors.subtext },
  catBtnTextActive: { color: '#fff' },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1, padding: 14, borderRadius: 10,
    borderWidth: 1, borderColor: Colors.border, alignItems: 'center',
  },
  cancelText: { color: Colors.subtext, fontWeight: '600' },
  addBtn: {
    flex: 1, padding: 14, borderRadius: 10,
    backgroundColor: Colors.primary, alignItems: 'center',
  },
  addText: { color: '#fff', fontWeight: '600' },
});
