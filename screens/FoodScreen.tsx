import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, Image, ActivityIndicator, Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { load, save } from '../utils/storage';
import { analyzeFoodImage, FoodAnalysisResult } from '../utils/foodAnalysis';

const FOOD_LOGS_KEY = 'food_logs';

interface FoodLog {
  id: string;
  date: string;
  mealType: '朝食' | '昼食' | '夕食' | '間食';
  foods: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  cost: number;
  imageUri?: string;
  note?: string;
}

const MEAL_TYPES = ['朝食', '昼食', '夕食', '間食'] as const;

const NUTRIENT_TARGETS = { calories: 2000, protein: 60, carbs: 250, fat: 65 };

export default function FoodScreen() {
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [mealType, setMealType] = useState<FoodLog['mealType']>('昼食');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<FoodAnalysisResult | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualFoods, setManualFoods] = useState('');
  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');
  const [manualCost, setManualCost] = useState('');
  const [note, setNote] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    load<FoodLog[]>(FOOD_LOGS_KEY, []).then(setLogs);
  }, []);

  const todayLogs = logs.filter((l) => l.date === today);
  const todayCalories = todayLogs.reduce((s, l) => s + l.calories, 0);
  const todayProtein = todayLogs.reduce((s, l) => s + l.protein, 0);
  const todayCarbs = todayLogs.reduce((s, l) => s + l.carbs, 0);
  const todayFat = todayLogs.reduce((s, l) => s + l.fat, 0);
  const todayCost = todayLogs.reduce((s, l) => s + l.cost, 0);

  const pickImage = async (useCamera: boolean) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('権限が必要です', '設定からカメラ/写真へのアクセスを許可してください');
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.7 });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setAnalysisResult(null);
      if (asset.base64) {
        setAnalyzing(true);
        try {
          const analysis = await analyzeFoodImage(asset.base64);
          setAnalysisResult(analysis);
        } catch {
          Alert.alert('解析エラー', '画像の解析に失敗しました。手動で入力してください。');
          setManualMode(true);
        } finally {
          setAnalyzing(false);
        }
      }
    }
  };

  const saveLog = async () => {
    let log: FoodLog;

    if (analysisResult) {
      log = {
        id: Date.now().toString(),
        date: today,
        mealType,
        foods: analysisResult.foods,
        calories: analysisResult.calories,
        protein: analysisResult.protein,
        carbs: analysisResult.carbs,
        fat: analysisResult.fat,
        cost: analysisResult.estimatedCost,
        imageUri: imageUri ?? undefined,
        note: analysisResult.advice,
      };
    } else {
      if (!manualFoods.trim()) return;
      log = {
        id: Date.now().toString(),
        date: today,
        mealType,
        foods: manualFoods.split('、').map((f) => f.trim()).filter(Boolean),
        calories: Number(manualCalories) || 0,
        protein: Number(manualProtein) || 0,
        carbs: Number(manualCarbs) || 0,
        fat: Number(manualFat) || 0,
        cost: Number(manualCost) || 0,
        note: note || undefined,
      };
    }

    const updated = [log, ...logs];
    setLogs(updated);
    await save(FOOD_LOGS_KEY, updated);
    resetForm();
    setModalVisible(false);
  };

  const resetForm = () => {
    setImageUri(null);
    setAnalysisResult(null);
    setManualMode(false);
    setManualFoods('');
    setManualCalories('');
    setManualProtein('');
    setManualCarbs('');
    setManualFat('');
    setManualCost('');
    setNote('');
    setMealType('昼食');
  };

  const deleteLog = async (id: string) => {
    const updated = logs.filter((l) => l.id !== id);
    setLogs(updated);
    await save(FOOD_LOGS_KEY, updated);
  };

  const NutrientBar = ({ label, value, target, color }: { label: string; value: number; target: number; color: string }) => (
    <View style={styles.nutrientRow}>
      <Text style={styles.nutrientLabel}>{label}</Text>
      <View style={styles.nutrientBarBg}>
        <View style={[styles.nutrientBarFill, { width: `${Math.min(value / target * 100, 100)}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.nutrientValue}>{value}<Text style={styles.nutrientUnit}>/{target}</Text></Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Today Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>今日の栄養</Text>
            <Text style={styles.summaryDate}>{today}</Text>
          </View>
          <View style={styles.calorieRow}>
            <Text style={styles.calorieValue}>{todayCalories}</Text>
            <Text style={styles.calorieUnit}>kcal / {NUTRIENT_TARGETS.calories}kcal</Text>
          </View>
          <View style={styles.calorieBarBg}>
            <View style={[styles.calorieBarFill, {
              width: `${Math.min(todayCalories / NUTRIENT_TARGETS.calories * 100, 100)}%`,
              backgroundColor: todayCalories > NUTRIENT_TARGETS.calories ? Colors.danger : Colors.success,
            }]} />
          </View>

          <NutrientBar label="タンパク質" value={todayProtein} target={NUTRIENT_TARGETS.protein} color="#4F6EF7" />
          <NutrientBar label="炭水化物" value={todayCarbs} target={NUTRIENT_TARGETS.carbs} color="#F7934F" />
          <NutrientBar label="脂質" value={todayFat} target={NUTRIENT_TARGETS.fat} color="#F7C34F" />

          <View style={styles.costRow}>
            <Ionicons name="cash-outline" size={16} color={Colors.subtext} />
            <Text style={styles.costText}>今日の食費: ¥{todayCost.toLocaleString()}</Text>
          </View>
        </View>

        {/* Meal Logs */}
        <Text style={styles.sectionTitle}>今日の食事記録</Text>
        {todayLogs.length === 0 && (
          <Text style={styles.emptyText}>「+」ボタンから食事を記録してください</Text>
        )}
        {todayLogs.map((log) => (
          <View key={log.id} style={styles.mealCard}>
            {log.imageUri && <Image source={{ uri: log.imageUri }} style={styles.mealImage} />}
            <View style={styles.mealInfo}>
              <View style={styles.mealHeader}>
                <Text style={styles.mealType}>{log.mealType}</Text>
                <TouchableOpacity onPress={() => deleteLog(log.id)}>
                  <Ionicons name="trash-outline" size={16} color={Colors.border} />
                </TouchableOpacity>
              </View>
              <Text style={styles.mealFoods}>{log.foods.join('、')}</Text>
              <View style={styles.mealStats}>
                <Text style={styles.mealStat}>{log.calories}kcal</Text>
                <Text style={styles.mealStatSep}>·</Text>
                <Text style={styles.mealStat}>P:{log.protein}g</Text>
                <Text style={styles.mealStatSep}>·</Text>
                <Text style={styles.mealStat}>¥{log.cost}</Text>
              </View>
              {log.note && <Text style={styles.mealNote}>{log.note}</Text>}
            </View>
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalCard} showsVerticalScrollIndicator={false}>
            <Text style={styles.modalTitle}>食事を記録</Text>

            {/* Meal Type */}
            <Text style={styles.modalLabel}>食事の種類</Text>
            <View style={styles.mealTypeRow}>
              {MEAL_TYPES.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.mealTypeBtn, mealType === m && styles.mealTypeBtnActive]}
                  onPress={() => setMealType(m)}
                >
                  <Text style={[styles.mealTypeBtnText, mealType === m && styles.mealTypeBtnTextActive]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Mode Toggle */}
            <View style={styles.modeRow}>
              <TouchableOpacity
                style={[styles.modeBtn, !manualMode && styles.modeBtnActive]}
                onPress={() => setManualMode(false)}
              >
                <Ionicons name="camera" size={16} color={!manualMode ? '#fff' : Colors.subtext} />
                <Text style={[styles.modeBtnText, !manualMode && styles.modeBtnTextActive]}>写真で解析</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeBtn, manualMode && styles.modeBtnActive]}
                onPress={() => setManualMode(true)}
              >
                <Ionicons name="pencil" size={16} color={manualMode ? '#fff' : Colors.subtext} />
                <Text style={[styles.modeBtnText, manualMode && styles.modeBtnTextActive]}>手動入力</Text>
              </TouchableOpacity>
            </View>

            {!manualMode ? (
              <View>
                {/* Camera Buttons */}
                <View style={styles.cameraRow}>
                  <TouchableOpacity style={styles.cameraBtn} onPress={() => pickImage(true)}>
                    <Ionicons name="camera" size={22} color={Colors.primary} />
                    <Text style={styles.cameraBtnText}>カメラ</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.cameraBtn} onPress={() => pickImage(false)}>
                    <Ionicons name="image" size={22} color={Colors.primary} />
                    <Text style={styles.cameraBtnText}>ライブラリ</Text>
                  </TouchableOpacity>
                </View>

                {imageUri && (
                  <Image source={{ uri: imageUri }} style={styles.previewImage} />
                )}

                {analyzing && (
                  <View style={styles.analyzingBox}>
                    <ActivityIndicator color={Colors.primary} />
                    <Text style={styles.analyzingText}>AIが食事を解析中...</Text>
                  </View>
                )}

                {analysisResult && (
                  <View style={styles.resultBox}>
                    <Text style={styles.resultTitle}>解析結果</Text>
                    <Text style={styles.resultFoods}>{analysisResult.foods.join('、')}</Text>
                    <View style={styles.resultGrid}>
                      <View style={styles.resultItem}>
                        <Text style={styles.resultItemValue}>{analysisResult.calories}</Text>
                        <Text style={styles.resultItemLabel}>kcal</Text>
                      </View>
                      <View style={styles.resultItem}>
                        <Text style={styles.resultItemValue}>{analysisResult.protein}g</Text>
                        <Text style={styles.resultItemLabel}>タンパク質</Text>
                      </View>
                      <View style={styles.resultItem}>
                        <Text style={styles.resultItemValue}>{analysisResult.carbs}g</Text>
                        <Text style={styles.resultItemLabel}>炭水化物</Text>
                      </View>
                      <View style={styles.resultItem}>
                        <Text style={styles.resultItemValue}>¥{analysisResult.estimatedCost}</Text>
                        <Text style={styles.resultItemLabel}>推定コスト</Text>
                      </View>
                    </View>
                    <View style={styles.adviceBox}>
                      <Text style={styles.adviceText}>💡 {analysisResult.advice}</Text>
                    </View>
                  </View>
                )}
              </View>
            ) : (
              <View>
                <TextInput style={styles.input} placeholder="食事内容（例: 白米、鶏むね肉の照り焼き）" value={manualFoods} onChangeText={setManualFoods} />
                <View style={styles.numericRow}>
                  <TextInput style={[styles.input, styles.numericInput]} placeholder="カロリー(kcal)" keyboardType="numeric" value={manualCalories} onChangeText={setManualCalories} />
                  <TextInput style={[styles.input, styles.numericInput]} placeholder="コスト(円)" keyboardType="numeric" value={manualCost} onChangeText={setManualCost} />
                </View>
                <View style={styles.numericRow}>
                  <TextInput style={[styles.input, styles.numericInput]} placeholder="タンパク質(g)" keyboardType="numeric" value={manualProtein} onChangeText={setManualProtein} />
                  <TextInput style={[styles.input, styles.numericInput]} placeholder="炭水化物(g)" keyboardType="numeric" value={manualCarbs} onChangeText={setManualCarbs} />
                  <TextInput style={[styles.input, styles.numericInput]} placeholder="脂質(g)" keyboardType="numeric" value={manualFat} onChangeText={setManualFat} />
                </View>
                <TextInput style={styles.input} placeholder="メモ（任意）" value={note} onChangeText={setNote} />
              </View>
            )}

            <View style={[styles.modalActions, { marginTop: 16 }]}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { resetForm(); setModalVisible(false); }}>
                <Text style={styles.cancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.addBtn, (!analysisResult && !manualFoods) && styles.addBtnDisabled]}
                onPress={saveLog}
                disabled={!analysisResult && !manualFoods}
              >
                <Text style={styles.addText}>保存</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 100 },
  summaryCard: {
    backgroundColor: Colors.card, borderRadius: 16, padding: 18, marginBottom: 20,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  summaryDate: { fontSize: 12, color: Colors.subtext },
  calorieRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 8 },
  calorieValue: { fontSize: 28, fontWeight: 'bold', color: Colors.text },
  calorieUnit: { fontSize: 13, color: Colors.subtext },
  calorieBarBg: { height: 8, backgroundColor: Colors.border, borderRadius: 4, marginBottom: 14 },
  calorieBarFill: { height: 8, borderRadius: 4 },
  nutrientRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  nutrientLabel: { width: 60, fontSize: 12, color: Colors.subtext },
  nutrientBarBg: { flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3 },
  nutrientBarFill: { height: 6, borderRadius: 3 },
  nutrientValue: { width: 56, fontSize: 12, fontWeight: '600', color: Colors.text, textAlign: 'right' },
  nutrientUnit: { fontSize: 10, color: Colors.subtext, fontWeight: 'normal' },
  costRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  costText: { fontSize: 13, color: Colors.subtext },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 10 },
  emptyText: { textAlign: 'center', color: Colors.subtext, marginTop: 20 },
  mealCard: {
    backgroundColor: Colors.card, borderRadius: 12, marginBottom: 12, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  mealImage: { width: '100%', height: 140, backgroundColor: Colors.border },
  mealInfo: { padding: 12 },
  mealHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  mealType: { fontSize: 12, fontWeight: '600', color: Colors.primary },
  mealFoods: { fontSize: 14, color: Colors.text, marginBottom: 6 },
  mealStats: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mealStat: { fontSize: 12, color: Colors.subtext },
  mealStatSep: { fontSize: 12, color: Colors.border },
  mealNote: { fontSize: 12, color: Colors.primary, marginTop: 6, fontStyle: 'italic' },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center',
    shadowColor: Colors.success, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, maxHeight: '90%',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 16 },
  modalLabel: { fontSize: 13, color: Colors.subtext, marginBottom: 8 },
  mealTypeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  mealTypeBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: Colors.border },
  mealTypeBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  mealTypeBtnText: { fontSize: 13, color: Colors.subtext },
  mealTypeBtnTextActive: { color: '#fff' },
  modeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  modeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border,
  },
  modeBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  modeBtnText: { fontSize: 14, color: Colors.subtext, fontWeight: '600' },
  modeBtnTextActive: { color: '#fff' },
  cameraRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  cameraBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, padding: 14, borderRadius: 12,
    borderWidth: 2, borderColor: Colors.primary, borderStyle: 'dashed',
  },
  cameraBtnText: { fontSize: 14, color: Colors.primary, fontWeight: '600' },
  previewImage: { width: '100%', height: 180, borderRadius: 12, marginBottom: 12 },
  analyzingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  analyzingText: { fontSize: 14, color: Colors.subtext },
  resultBox: {
    backgroundColor: '#F0F4FF', borderRadius: 12, padding: 14, marginBottom: 4,
  },
  resultTitle: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginBottom: 6 },
  resultFoods: { fontSize: 14, color: Colors.text, marginBottom: 12 },
  resultGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  resultItem: { flex: 1, minWidth: 70, alignItems: 'center', backgroundColor: Colors.card, borderRadius: 8, padding: 8 },
  resultItemValue: { fontSize: 16, fontWeight: 'bold', color: Colors.text },
  resultItemLabel: { fontSize: 11, color: Colors.subtext, marginTop: 2 },
  adviceBox: { backgroundColor: Colors.card, borderRadius: 8, padding: 10 },
  adviceText: { fontSize: 13, color: Colors.text, lineHeight: 18 },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12, marginBottom: 10, fontSize: 15 },
  numericRow: { flexDirection: 'row', gap: 8 },
  numericInput: { flex: 1 },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelText: { color: Colors.subtext, fontWeight: '600' },
  addBtn: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: Colors.primary, alignItems: 'center' },
  addBtnDisabled: { backgroundColor: Colors.border },
  addText: { color: '#fff', fontWeight: '600' },
});
