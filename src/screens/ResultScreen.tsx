import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function ResultScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  // We now expect 'allValues' which contains { nasdaq, sp500, gold, bitcoin }
  // Fallback handling included for safety
  const { amount, allValues } = route.params as any;

  // Helper Component for each Row
  const InvestmentRow = ({
    label,
    value,
    color,
  }: {
    label: string;
    value: number;
    color: string;
  }) => {
    const profit = value - amount;
    const isPositive = profit >= 0;

    return (
      <View style={styles.row}>
        <View style={styles.rowLeft}>
          <View style={[styles.iconDot, { backgroundColor: color }]} />
          <Text style={styles.assetName}>{label}</Text>
        </View>

        <View style={styles.rowRight}>
          <Text style={styles.assetValue}>${value.toFixed(2)}</Text>
          <Text
            style={[
              styles.assetProfit,
              { color: isPositive ? "#4CAF50" : "#F44336" },
            ]}
          >
            {isPositive ? "+" : ""}${profit.toFixed(2)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Opportunity Analysis</Text>

      {/* 1. The Spending Card */}
      <View style={styles.card}>
        <Text style={styles.label}>You just spent</Text>
        <Text style={styles.spentAmount}>${amount.toFixed(2)}</Text>
        <Text style={styles.subtext}>If you invested this 1 year ago...</Text>
      </View>

      {/* 2. The Comparison List */}
      <View style={styles.listContainer}>
        {allValues ? (
          <>
            <InvestmentRow
              label="Bitcoin"
              value={allValues.bitcoin}
              color="#F7931A"
            />
            <InvestmentRow
              label="NASDAQ 100"
              value={allValues.nasdaq}
              color="#0091EA"
            />
            <InvestmentRow
              label="Gold"
              value={allValues.gold}
              color="#D4AF37"
            />
            <InvestmentRow
              label="S&P 500"
              value={allValues.sp500}
              color="#1E88E5"
            />
          </>
        ) : (
          <Text style={{ color: "#fff", textAlign: "center" }}>
            Data unavailable
          </Text>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Logging this helps you visualize the true cost of small expenses.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate("Dashboard" as never)}
        >
          <Text style={styles.buttonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#1a1a2e",
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    color: "#fff",
    marginBottom: 20,
    fontWeight: "bold",
    marginTop: 40,
  },

  // Top Card
  card: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  label: {
    fontSize: 14,
    color: "#666",
    textTransform: "uppercase",
    marginBottom: 5,
  },
  spentAmount: {
    fontSize: 42,
    fontWeight: "800",
    color: "#333",
    marginBottom: 5,
  },
  subtext: { fontSize: 14, color: "#888", fontStyle: "italic" },

  // List Section
  listContainer: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.1)", // Glass effect
    borderRadius: 20,
    padding: 10,
    marginBottom: 30,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  rowLeft: { flexDirection: "row", alignItems: "center" },
  iconDot: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  assetName: { color: "#fff", fontSize: 16, fontWeight: "600" },

  rowRight: { alignItems: "flex-end" },
  assetValue: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  assetProfit: { fontSize: 12, fontWeight: "600" },

  // Footer
  footer: { width: "100%", alignItems: "center" },
  footerText: {
    color: "#888",
    textAlign: "center",
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  button: {
    width: "100%",
    height: 55,
    backgroundColor: "#e94560",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#e94560",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
