import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      console.log("[ErrorBoundary]", error?.message || error);
    }
  }
  render() {
    if (this.state.error) {
      return (
        <View style={styles.root}>
          <Text style={styles.title}>Oups, un probleme est survenu</Text>
          <Text style={styles.msg}>Cet ecran n'a pas pu se charger.</Text>
          <Text style={styles.detail} numberOfLines={4}>
            {String(this.state.error?.message || this.state.error || "")}
          </Text>
          <TouchableOpacity style={styles.btn} onPress={() => this.setState({ error: null })}>
            <Text style={styles.btnT}>Reessayer</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a", alignItems: "center", justifyContent: "center", padding: 24 },
  title: { color: "#fff", fontWeight: "900", fontSize: 18, textAlign: "center" },
  msg: { color: "#a3a3a3", marginTop: 8, textAlign: "center" },
  detail: { color: "#666", marginTop: 12, fontSize: 11, textAlign: "center" },
  btn: { marginTop: 20, backgroundColor: "#ff6a00", borderRadius: 24, paddingHorizontal: 28, paddingVertical: 14 },
  btnT: { color: "#fff", fontWeight: "800" },
});
