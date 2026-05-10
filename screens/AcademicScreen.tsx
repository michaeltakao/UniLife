import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { load, save, KEYS } from '../utils/storage';

interface Assignment {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  done: boolean;
}

export default function AcademicScreen() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const fetch = async () => {
      const a = await load<Assignment[]>(KEYS.ASSIGNMENTS, []);
      setAssignments(a);
    };
    fetch();
  }, []);

  const addAssignment = async () => {
    if (!title.trim() || !dueDate) return;
    const a: Assignment = {
      id: Date.now().toString(),
      title: title.trim(),
      subject: subject.trim(),
      dueDate,
      done: false,
    };
    const updated = [...assignments, a].sort((x, y) => x.dueDate.localeCompare(y.dueDate));
    setAssignments(updated);
    await save(KEYS.ASSIGNMENTS, updated);
    setTitle('');
    setSubject('');
    setDueDate('');
    setModalVisible(false);
  };

  const toggleDone = async (id: string) => {
    const updated = assignments.map((a) =>
      a.id === id ? { ...a, done: !a.done } : a
    );
    setAssignments(updated);
    await save(KEYS.ASSIGNMENTS, updated);
  };

  const deleteAssignment = async (id: string) => {
    const updated = assignments.filter((a) => a.id !== id);
    setAssignments(updated);
    await save(KEYS.ASSIGNMENTS, updated);
  };

  const daysUntil = (date: string) => {
    const diff = Math.ceil((new Date(date).getTime() - new Date(today).getTime()) / 86400000);
    if (diff < 0) return '期限切れ';
    if (diff === 0) return '今日';
    return `あと${diff}日`;
  };

  const urgencyColor = (date: string) => {
    const diff = Math.ceil((new Date(date).getTime() - new Date(today).getTime()) / 86400000);
    if (diff < 0) return Colors.danger;
    if (diff <= 2) return Colors.danger;
    if (diff <= 5) return Colors.warning;
    return Colors.success;
  };

  const pending = assignments.filter((a) => !a.done);
  const done = assignments.filter((a) => a.done);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{pending.length}</Text>
            <Text style={styles.statLabel}>未完了</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: Colors.success }]}>{done.length}</Text>
            <Text style={styles.statLabel}>完了</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>未完了の課題</Text>
        {pending.map((a) => (
          <View key={a.id} style={styles.card}>
            <TouchableOpacity style={styles.checkBtn} onPress={() => toggleDone(a.id)}>
              <Ionicons name="ellipse-outline" size={22} color={Colors.border} />
            </TouchableOpacity>
            <View style={styles.info}>
              <Text style={styles.assignTitle}>{a.title}</Text>
              {a.subject ? <Text style={styles.subject}>{a.subject}</Text> : null}
              <View style={styles.dueBadge}>
                <Ionicons name="time-outline" size={12} color={urgencyColor(a.dueDate)} />
                <Text style={[styles.dueText, { color: urgencyColor(a.dueDate) }]}>
                  {a.dueDate}（{daysUntil(a.dueDate)}）
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => deleteAssignment(a.id)}>
              <Ionicons name="trash-outline" size={18} color={Colors.border} />
            </TouchableOpacity>
          </View>
        ))}
        {pending.length === 0 && <Text style={styles.emptyText}>未完了の課題はありません 🎉</Text>}

        {done.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>完了済み</Text>
            {done.map((a) => (
              <TouchableOpacity key={a.id} style={[styles.card, styles.doneCard]} onPress={() => toggleDone(a.id)}>
                <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
                <View style={styles.info}>
                  <Text style={[styles.assignTitle, styles.doneText]}>{a.title}</Text>
                  {a.subject ? <Text style={styles.subject}>{a.subject}</Text> : null}
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>課題を追加</Text>
            <TextInput
              style={styles.input}
              placeholder="課題名"
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="科目名（任意）"
              value={subject}
              onChangeText={setSubject}
            />
            <TextInput
              style={styles.input}
              placeholder="締切日（例: 2026-05-20）"
              value={dueDate}
              onChangeText={setDueDate}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addBtn} onPress={addAssignment}>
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
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statCard: {
    flex: 1, backgroundColor: Colors.card, borderRadius: 12, padding: 16, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  statValue: { fontSize: 28, fontWeight: 'bold', color: Colors.danger },
  statLabel: { fontSize: 12, color: Colors.subtext, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 10 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card,
    borderRadius: 12, padding: 14, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  doneCard: { backgroundColor: '#F9FAFB', opacity: 0.8 },
  checkBtn: { marginRight: 12 },
  info: { flex: 1 },
  assignTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  doneText: { color: Colors.subtext, textDecorationLine: 'line-through' },
  subject: { fontSize: 12, color: Colors.subtext, marginTop: 2 },
  dueBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  dueText: { fontSize: 12, fontWeight: '500' },
  emptyText: { textAlign: 'center', color: Colors.subtext, marginTop: 20 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    shadowColor: Colors.primary, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: Colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 16 },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 15 },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelText: { color: Colors.subtext, fontWeight: '600' },
  addBtn: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: Colors.primary, alignItems: 'center' },
  addText: { color: '#fff', fontWeight: '600' },
});
