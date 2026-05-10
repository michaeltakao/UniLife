import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Colors } from './constants/colors';

import HomeScreen from './screens/HomeScreen';
import HabitsScreen from './screens/HabitsScreen';
import FoodScreen from './screens/FoodScreen';
import FinanceScreen from './screens/FinanceScreen';
import AcademicScreen from './screens/AcademicScreen';
import AISupportScreen from './screens/AISupportScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
              ホーム: focused ? 'home' : 'home-outline',
              習慣: focused ? 'fitness' : 'fitness-outline',
              食事: focused ? 'nutrition' : 'nutrition-outline',
              家計: focused ? 'wallet' : 'wallet-outline',
              学業: focused ? 'school' : 'school-outline',
              AIサポート: focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline',
            };
            return <Ionicons name={icons[route.name]} size={size} color={color} />;
          },
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.subtext,
          tabBarStyle: {
            backgroundColor: Colors.tabBar,
            borderTopColor: Colors.border,
            paddingBottom: 8,
            height: 60,
          },
          tabBarLabelStyle: { fontSize: 11, marginBottom: 2 },
          headerStyle: { backgroundColor: Colors.card, shadowColor: 'transparent' },
          headerTitleStyle: { fontWeight: '700', color: Colors.text, fontSize: 17 },
        })}
      >
        <Tab.Screen name="ホーム" component={HomeScreen} />
        <Tab.Screen name="習慣" component={HabitsScreen} />
        <Tab.Screen name="食事" component={FoodScreen} />
        <Tab.Screen name="家計" component={FinanceScreen} />
        <Tab.Screen name="学業" component={AcademicScreen} />
        <Tab.Screen name="AIサポート" component={AISupportScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
