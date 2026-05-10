import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Colors } from '../constants/colors';
import { load, KEYS } from '../utils/storage';

export default function HomeScreen() {
  const [todayExpense, setTodayExpense] = useState(0);
  const [habitsDone, setHabitsDone] = useState(0);
  const [habitsTotal, setHabitsTotal] = useState(0);
  const [upcomingAssignment, setUpcomingAssignment] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const fetchData = async () => {
      const transactions: any[] = await load(KEYS.TRANSACTIONS, []);
      const expense = transactions
        .filter((t) => t.date === today && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      setTodayExpense(expense);

      const habits: any[] = await load(KEYS.HABITS, []);
      const logs: Record<string, string[]> = await load(KEYS.HABIT_LOGS, {});
      const doneLogs = logs[today] ?? [];
      setHabitsTotal(habits.length);
      setHabitsDone(doneLogs.length);

      const assignments: any[] = await load(KEYS.ASSIGNMENTS, []);
      const upcoming = assignments
        .filter((a) => !a.done && a.dueDate >= today)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
      setUpcomingAssignment(upcoming ? `${upcoming.title}（${upcoming.dueDate}）` : null);
    };
    fetchData();
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 5) return 'こんばんは';
    if (h < 11) return 'おはようございます';
    if (h < 18) return 'こんにちは';
    return 'こんばんは';
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>{greeting()} 👋</Text>
      <Text style={styles.date}>{new Date().toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' })}</Text>

      <View style={styles.cardRow}>
        <View style={[styles.card, { borderLeftColor: Colors.primary }]}>
          <Text style={styles.cardLabel}>今日の支出</Text>
          <Text style={styles.cardValue}>¥{todayExpense.toLocaleString()}</Text>
        </View>
        <View style={[styles.card, { borderLeftColor: Colors.success }]}>
          <Text style={styles.cardLabel}>習慣達成</Text>
          <Text style={styles.cardValue}>{habitsDone} / {habitsTotal}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>直近の課題</Text>
        {upcomingAssignment ? (
          <View style={styles.assignmentCard}>
            <Text style={styles.assignmentText}>📚 {upcomingAssignment}</Text>
          </View>
        ) : (
          <Text style={styles.emptyText}>課題はありません</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>今日のヒント 💡</Text>
        <View style={styles.tipCard}>
          <Text style={styles.tipText}>悩みや相談があれば「AIサポート」タブへ。一緒に解決策を考えます！</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20 },
  greeting: { fontSize: 26, fontWeight: 'bold', color: Colors.text, marginBottom: 4 },
  date: { fontSize: 14, color: Colors.subtext, marginBottom: 20 },
  cardRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  card: {
    flex: 1, backgroundColor: Colors.card, borderRadius: 12,
    padding: 16, borderLeftWidth: 4,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  cardLabel: { fontSize: 12, color: Colors.subtext, marginBottom: 6 },
  cardValue: { fontSize: 22, fontWeight: 'bold', color: Colors.text },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 10 },
  assignmentCard: {
    backgroundColor: Colors.card, borderRadius: 10, padding: 14,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  assignmentText: { fontSize: 14, color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.subtext },
  tipCard: {
    backgroundColor: '#EEF2FF', borderRadius: 10, padding: 14,
  },
  tipText: { fontSize: 14, color: Colors.primary, lineHeight: 20 },
});
