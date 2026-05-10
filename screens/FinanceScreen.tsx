import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { load, save, KEYS } from '../utils/storage';

interface Transaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  note: string;
  date: string;
}

const EXPENSE_CATS = ['食費', '交通費', '娯楽', '日用品', '学費', '家賃', 'その他'];
const INCOME_CATS = ['仕送り', 'バイト', '奨学金', 'その他'];

export default function FinanceScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budget, setBudget] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [budgetModal, setBudgetModal] = useState(false);
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState('食費');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [budgetInput, setBudgetInput] = useState('');

  const thisMonth = new Date().toISOString().slice(0, 7);

  useEffect(() => {
    const fetch = async () => {
      const t = await load<Transaction[]>(KEYS.TRANSACTIONS, []);
      const b = await load<number>(KEYS.BUDGET, 0);
      setTransactions(t);
      setBudget(b);
    };
    fetch();
  }, []);

  const monthlyTx = transactions.filter((t) => t.date.startsWith(thisMonth));
  const totalIncome = monthlyTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthlyTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;
  const budgetUsage = budget > 0 ? Math.min(totalExpense / budget, 1) : 0;

  const addTransaction = async () => {
    if (!amount || isNaN(Number(amount))) return;
    const tx: Transaction = {
      id: Date.now().toString(),
      type,
      category,
      amount: Number(amount),
      note,
      date: new Date().toISOString().split('T')[0],
    };
    const updated = [tx, ...transactions];
    setTransactions(updated);
    await save(KEYS.TRANSACTIONS, updated);
    setAmount('');
    setNote('');
    setModalVisible(false);
  };

  const saveBudget = async () => {
    const b = Number(budgetInput);
    setBudget(b);
    await save(KEYS.BUDGET, b);
    setBudgetModal(false);
  };

  const cats = type === 'expense' ? EXPENSE_CATS : INCOME_CATS;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryMonth}>{thisMonth.replace('-', '年')}月</Text>
          <Text style={styles.balanceLabel}>残高</Text>
          <Text style={[styles.balance, { color: balance >= 0 ? Colors.success : Colors.danger }]}>
            ¥{balance.toLocaleString()}
          </Text>
          <View style={styles.incomeExpenseRow}>
            <View style={styles.ie}>
              <Text style={styles.ieLabel}>💰 収入</Text>
              <Text style={[styles.ieValue, { color: Colors.success }]}>¥{totalIncome.toLocaleString()}</Text>
            </View>
            <View style={styles.ie}>
              <Text style={styles.ieLabel}>💸 支出</Text>
              <Text style={[styles.ieValue, { color: Colors.danger }]}>¥{totalExpense.toLocaleString()}</Text>
            </View>
          </View>
        </View>

        {/* Budget */}
        <TouchableOpacity style={styles.budgetCard} onPress={() => { setBudgetInput(String(budget)); setBudgetModal(true); }}>
          <View style={styles.budgetHeader}>
            <Text style={styles.budgetLabel}>今月の予算</Text>
            <Text style={styles.budgetEdit}>編集</Text>
          </View>
          <Text style={styles.budgetValue}>¥{budget.toLocaleString()}</Text>
          {budget > 0 && (
            <>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${budgetUsage * 100}%`, backgroundColor: budgetUsage > 0.8 ? Colors.danger : Colors.primary }]} />
              </View>
              <Text style={styles.budgetUsageText}>{Math.round(budgetUsage * 100)}% 使用</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Recent */}
        <Text style={styles.sectionTitle}>履歴</Text>
        {monthlyTx.slice(0, 20).map((tx) => (
          <View key={tx.id} style={styles.txRow}>
            <View>
              <Text style={styles.txCategory}>{tx.category}</Text>
              {tx.note ? <Text style={styles.txNote}>{tx.note}</Text> : null}
              <Text style={styles.txDate}>{tx.date}</Text>
            </View>
            <Text style={[styles.txAmount, { color: tx.type === 'income' ? Colors.success : Colors.danger }]}>
              {tx.type === 'income' ? '+' : '-'}¥{tx.amount.toLocaleString()}
            </Text>
          </View>
        ))}
        {monthlyTx.length === 0 && <Text style={styles.emptyText}>記録がありません</Text>}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>記録を追加</Text>
            <View style={styles.typeRow}>
              {(['expense', 'income'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeBtn, type === t && styles.typeBtnActive]}
                  onPress={() => { setType(t); setCategory(t === 'expense' ? '食費' : '仕送り'); }}
                >
                  <Text style={[styles.typeBtnText, type === t && styles.typeBtnTextActive]}>
                    {t === 'expense' ? '支出' : '収入'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="金額"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TextInput
              style={styles.input}
              placeholder="メモ（任意）"
              value={note}
              onChangeText={setNote}
            />
            <View style={styles.catWrap}>
              {cats.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.catChip, category === c && styles.catChipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.catChipText, category === c && styles.catChipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addBtn} onPress={addTransaction}>
                <Text style={styles.addText}>追加</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Budget Modal */}
      <Modal visible={budgetModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>今月の予算を設定</Text>
            <TextInput
              style={styles.input}
              placeholder="金額（例: 80000）"
              keyboardType="numeric"
              value={budgetInput}
              onChangeText={setBudgetInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setBudgetModal(false)}>
                <Text style={styles.cancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addBtn} onPress={saveBudget}>
                <Text style={styles.addText}>保存</Text>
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
  summaryCard: {
    backgroundColor: Colors.primary, borderRadius: 16, padding: 20, marginBottom: 16,
  },
  summaryMonth: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 4 },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  balance: { fontSize: 32, fontWeight: 'bold', color: '#fff', marginBottom: 16 },
  incomeExpenseRow: { flexDirection: 'row', gap: 20 },
  ie: {},
  ieLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginBottom: 2 },
  ieValue: { fontSize: 16, fontWeight: '600', color: '#fff' },
  budgetCard: {
    backgroundColor: Colors.card, borderRadius: 12, padding: 16, marginBottom: 20,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  budgetHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  budgetLabel: { fontSize: 13, color: Colors.subtext },
  budgetEdit: { fontSize: 13, color: Colors.primary },
  budgetValue: { fontSize: 20, fontWeight: 'bold', color: Colors.text, marginBottom: 10 },
  progressBar: { height: 8, backgroundColor: Colors.border, borderRadius: 4, marginBottom: 4 },
  progressFill: { height: 8, borderRadius: 4 },
  budgetUsageText: { fontSize: 12, color: Colors.subtext },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 10 },
  txRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: 10, padding: 12, marginBottom: 8,
  },
  txCategory: { fontSize: 14, fontWeight: '600', color: Colors.text },
  txNote: { fontSize: 12, color: Colors.subtext },
  txDate: { fontSize: 11, color: Colors.subtext, marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: 'bold' },
  emptyText: { textAlign: 'center', color: Colors.subtext, marginTop: 20 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.secondary, justifyContent: 'center', alignItems: 'center',
    shadowColor: Colors.secondary, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: Colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 16 },
  typeRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  typeBtn: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  typeBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeBtnText: { fontWeight: '600', color: Colors.subtext },
  typeBtnTextActive: { color: '#fff' },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 15 },
  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: Colors.border },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catChipText: { fontSize: 13, color: Colors.subtext },
  catChipTextActive: { color: '#fff' },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelText: { color: Colors.subtext, fontWeight: '600' },
  addBtn: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: Colors.primary, alignItems: 'center' },
  addText: { color: '#fff', fontWeight: '600' },
});
