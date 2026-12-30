import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ZegoUIKitPrebuiltCall, ONE_ON_ONE_VOICE_CALL_CONFIG } from "@zegocloud/zego-uikit-prebuilt-call-rn";

const clean = (s) => String(s || "").replace(/[^a-zA-Z0-9_]/g, "_");

export default function Screen() {
  const params = useLocalSearchParams();
  const [me, setMe] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem("boom-user");
        if (raw) setMe(JSON.parse(raw));
      } catch (e) {}
    })();
  }, []);

  const callID = clean(params.callID || params.id || "boom_call");

  if (!me) {
    return (
      <View style={s.c}>
        <Text style={s.t}>Connexion appel...</Text>
      </View>
    );
  }

  const userID = clean(me.phone || me.id || "user1").replace(/^_+/, "") || "user1";

  return (
    <View style={{ flex: 1 }}>
      <ZegoUIKitPrebuiltCall
        appID={Number(process.env.EXPO_PUBLIC_APP_ID)}
        appSign={process.env.EXPO_PUBLIC_EXTRA_SECRET}
        userID={userID}
        userName={me.name || userID}
        callID={callID}
        config={{
          ...ONE_ON_ONE_VOICE_CALL_CONFIG,
          turnOnCameraWhenJoining: false,
          onCallEnd: () => { try { router.back(); } catch (e) {} },
          onHangUp: () => { try { router.back(); } catch (e) {} },
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#000" },
  t: { color: "#fff", fontWeight: "700" },
});
