import React from "react";
import { Tabs } from "expo-router";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function TabIcon({ emoji, focused, big }) {
  return (
    <View style={{ alignItems: "center", marginTop: big ? -4 : 0, opacity: focused ? 1 : 0.75 }}>
      {/* Même taille focused / non-focused pour éviter le saut */}
      <Text style={{ fontSize: big ? 26 : 20, color: focused ? "#ff6a00" : undefined }}>{emoji}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom || 0;
  const height = 62 + bottom;
  const paddingBottom = bottom + 4;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: "#0a0a0a",
          borderTopColor: "#1a1a1a",
          height,
          paddingBottom,
          paddingTop: 4,
        },
        tabBarActiveTintColor: "#ff6a00",
        tabBarInactiveTintColor: "#888",
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Accueil",
          tabBarAccessibilityLabel: "Accueil",
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Explorer",
          tabBarAccessibilityLabel: "Explorer",
          tabBarIcon: ({ focused }) => <TabIcon emoji="🔍" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "Créer",
          tabBarAccessibilityLabel: "Créer",
          tabBarIcon: ({ focused }) => <TabIcon emoji="➕" focused={focused} big />,
        }}
      />
      <Tabs.Screen
        name="sports"
        options={{
          title: "Sport",
          tabBarAccessibilityLabel: "Sport",
          tabBarIcon: ({ focused }) => <TabIcon emoji="⚽" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarAccessibilityLabel: "Profil",
          tabBarIcon: ({ focused }) => <TabIcon emoji="👤" focused={focused} />,
        }}
      />
      {/* Onglets cachés mais routes valides */}
      <Tabs.Screen name="chat" options={{ href: null }} />
      <Tabs.Screen name="ai" options={{ href: null }} />
          <Tabs.Screen
        name="basic"
        options={{
          title: "Basic",
          tabBarAccessibilityLabel: "Basic",
          tabBarIcon: ({ focused }) => <TabIcon emoji="B" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
