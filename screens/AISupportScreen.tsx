import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { load, save, KEYS } from '../utils/storage';
import { askGemini } from '../utils/gemini';

interface Message {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: string;
}

const STARTER_PROMPTS = [
  '最近お金が足りなくて不安',
  '筋トレを続けるコツを教えて',
  '課題が終わらなくて焦ってる',
  '睡眠が不規則で困ってる',
  'バイトと勉強の両立が難しい',
];

export default function AISupportScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const fetch = async () => {
      const saved = await load<Message[]>(KEYS.AI_CHATS, []);
      if (saved.length === 0) {
        const welcome: Message = {
          id: '0',
          role: 'ai',
          text: 'こんにちは！一人暮らしの大学生活、いろいろ大変なこともありますよね。\n学業・お金・健康・目標など、どんな悩みでも気軽に話しかけてください。\n一緒に解決策を考えます 💪',
          timestamp: new Date().toISOString(),
        };
        setMessages([welcome]);
      } else {
        setMessages(saved);
      }
    };
    fetch();
  }, []);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: text.trim(),
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const reply = await askGemini(text.trim());
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: reply,
        timestamp: new Date().toISOString(),
      };
      const final = [...newMessages, aiMsg];
      setMessages(final);
      await save(KEYS.AI_CHATS, final.slice(-50));
    } catch {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: '申し訳ありません、エラーが発生しました。インターネット接続を確認してください。',
        timestamp: new Date().toISOString(),
      };
      setMessages([...newMessages, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = async () => {
    setMessages([]);
    await save(KEYS.AI_CHATS, []);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Header actions */}
      <View style={styles.headerActions}>
        <TouchableOpacity onPress={clearChat}>
          <Text style={styles.clearText}>履歴を消去</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messages}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[styles.bubble, msg.role === 'user' ? styles.userBubble : styles.aiBubble]}
          >
            {msg.role === 'ai' && (
              <View style={styles.aiAvatar}>
                <Text style={styles.aiAvatarText}>AI</Text>
              </View>
            )}
            <View style={[styles.bubbleContent, msg.role === 'user' ? styles.userContent : styles.aiContent]}>
              <Text style={[styles.bubbleText, msg.role === 'user' && styles.userText]}>
                {msg.text}
              </Text>
            </View>
          </View>
        ))}

        {loading && (
          <View style={[styles.bubble, styles.aiBubble]}>
            <View style={styles.aiAvatar}>
              <Text style={styles.aiAvatarText}>AI</Text>
            </View>
            <View style={styles.aiContent}>
              <ActivityIndicator size="small" color={Colors.primary} />
            </View>
          </View>
        )}

        {/* Starter prompts */}
        {messages.length <= 1 && (
          <View style={styles.starters}>
            <Text style={styles.startersLabel}>よくある相談</Text>
            {STARTER_PROMPTS.map((p) => (
              <TouchableOpacity key={p} style={styles.starterBtn} onPress={() => sendMessage(p)}>
                <Text style={styles.starterText}>{p}</Text>
                <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.inputField}
          placeholder="悩みや相談を入力..."
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || loading}
        >
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerActions: {
    flexDirection: 'row', justifyContent: 'flex-end',
    paddingHorizontal: 16, paddingVertical: 8,
  },
  clearText: { fontSize: 13, color: Colors.subtext },
  messages: { padding: 16, paddingBottom: 8 },
  bubble: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end' },
  userBubble: { justifyContent: 'flex-end' },
  aiBubble: { justifyContent: 'flex-start' },
  aiAvatar: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    marginRight: 8,
  },
  aiAvatarText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  bubbleContent: {
    maxWidth: '78%', borderRadius: 16, padding: 12,
  },
  userContent: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  aiContent: {
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 4,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    minWidth: 60, minHeight: 36, justifyContent: 'center',
  },
  bubbleText: { fontSize: 15, color: Colors.text, lineHeight: 22 },
  userText: { color: '#fff' },
  starters: { marginTop: 16 },
  startersLabel: { fontSize: 13, color: Colors.subtext, marginBottom: 8 },
  starterBtn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: 10, padding: 12, marginBottom: 8,
    borderWidth: 1, borderColor: Colors.border,
  },
  starterText: { fontSize: 14, color: Colors.text },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    padding: 12, paddingBottom: 28, backgroundColor: Colors.card,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  inputField: {
    flex: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, maxHeight: 120,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: Colors.border },
});
