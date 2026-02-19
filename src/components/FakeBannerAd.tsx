import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function FakeBannerAd() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Ad Banner Placeholder</Text>
      <Text style={styles.subtext}>
        (Real ads only appear in production build)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 320,
    height: 50,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#bdbdbd",
    marginVertical: 10,
  },
  text: {
    fontWeight: "bold",
    color: "#616161",
    fontSize: 12,
  },
  subtext: {
    fontSize: 10,
    color: "#757575",
  },
});
