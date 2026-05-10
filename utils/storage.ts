import AsyncStorage from '@react-native-async-storage/async-storage';

export const save = async (key: string, value: any) => {
  await AsyncStorage.setItem(key, JSON.stringify(value));
};

export const load = async <T>(key: string, fallback: T): Promise<T> => {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : fallback;
};

export const remove = async (key: string) => {
  await AsyncStorage.removeItem(key);
};

export const KEYS = {
  HABITS: 'habits',
  HABIT_LOGS: 'habit_logs',
  TRANSACTIONS: 'transactions',
  BUDGET: 'budget',
  ASSIGNMENTS: 'assignments',
  TIMETABLE: 'timetable',
  AI_CHATS: 'ai_chats',
};
