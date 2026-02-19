import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Dimensions,
  Alert,
  ScrollView,
  Modal,
  TextInput,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LineChart, PieChart } from "react-native-chart-kit";
import { Ionicons } from "@expo/vector-icons";
import {
  getExpensesFromDb,
  Expense,
  deleteExpenseFromDb,
} from "../services/expenseService";
import FakeBannerAd from "../components/FakeBannerAd";

const SCREEN_WIDTH = Dimensions.get("window").width;
type AssetType = "nasdaq" | "bitcoin" | "gold" | "sp500";

// --- HELPERS ---
const getMonthlyStats = (expenses: Expense[], asset: AssetType) => {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Filter for THIS month's expenses (excluding savings)
  const monthlyExpenses = expenses.filter(
    (e) =>
      e.type !== "saving" &&
      e.date.getMonth() === currentMonth &&
      e.date.getFullYear() === currentYear
  );

  // --- THE FIX IS HERE ---
  // If it is recurring, we count the ANNUAL commitment (Amount * 12)
  // If it is one-time, we count just the Amount
  const spent = monthlyExpenses.reduce((sum, item) => {
    const principal = item.isRecurring ? item.amount * 12 : item.amount;
    return sum + principal;
  }, 0);

  const potential = monthlyExpenses.reduce(
    (sum, item) => sum + (item.calculatedValues[asset] || 0),
    0
  );

  // Missed Gains = (Projected Value) - (Principal Committed)
  const missedGains = potential - spent;

  return { spent, potential, missedGains };
};

const getCategoryData = (expenses: Expense[], asset: AssetType) => {
  const leakageItems = expenses.filter((e) => e.type !== "saving");
  const categoryTotals: Record<string, number> = {};
  leakageItems.forEach((item) => {
    const val = item.calculatedValues[asset] || 0;
    const cat = item.category ? item.category.trim() : "Uncategorized";
    categoryTotals[cat] = (categoryTotals[cat] || 0) + val;
  });
  const chartColors = [
    "#E57373",
    "#BA68C8",
    "#64B5F6",
    "#4DB6AC",
    "#FFF176",
    "#FFB74D",
    "#A1887F",
  ];
  return Object.keys(categoryTotals).map((key, index) => ({
    name: key,
    population: parseFloat(categoryTotals[key].toFixed(2)),
    color: chartColors[index % chartColors.length],
    legendFontColor: "#7F7F7F",
    legendFontSize: 12,
  }));
};

const getTrendData = (expenses: Expense[], asset: AssetType) => {
  const leakageItems = expenses.filter((e) => e.type !== "saving");
  const months = new Set(
    leakageItems.map((e) => e.date.getMonth() + "-" + e.date.getFullYear())
  );
  if (months.size < 2) return null;

  const sorted = [...leakageItems].sort(
    (a, b) => a.date.getTime() - b.date.getTime()
  );
  const monthlyTotals: Record<string, number> = {};
  let cumulative = 0;
  sorted.forEach((item) => {
    const month = item.date.toLocaleDateString("en-US", { month: "short" });
    cumulative += item.calculatedValues[asset] || 0;
    monthlyTotals[month] = cumulative;
  });
  return {
    labels: Object.keys(monthlyTotals).slice(-6),
    datasets: [{ data: Object.values(monthlyTotals).slice(-6) }],
  };
};

export default function DashboardScreen({ navigation }: any) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState<AssetType>("nasdaq");

  // Limit State
  const [monthlyLimit, setMonthlyLimit] = useState(100);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [tempLimit, setTempLimit] = useState("100");

  const loadData = async () => {
    setLoading(true);
    const data = await getExpensesFromDb();
    setExpenses(data);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleDelete = (id: string | undefined) => {
    if (!id) return;
    Alert.alert("Delete", "Remove this item?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteExpenseFromDb(id);
          loadData();
        },
      },
    ]);
  };

  // --- CALCULATIONS ---
  const expensesOnly = expenses.filter((e) => e.type !== "saving");
  const savingsOnly = expenses.filter((e) => e.type === "saving");

  const totalLost = expensesOnly.reduce(
    (sum, item) => sum + (item.calculatedValues[selectedAsset] || 0),
    0
  );
  const totalCreated = savingsOnly.reduce(
    (sum, item) => sum + (item.calculatedValues[selectedAsset] || 0),
    0
  );

  const monthlyStats = getMonthlyStats(expenses, selectedAsset);
  const isMarketDown = monthlyStats.missedGains < 0;
  const progressPercent = isMarketDown
    ? 0
    : Math.min(monthlyStats.missedGains / monthlyLimit, 1);
  const isOverLimit = !isMarketDown && monthlyStats.missedGains > monthlyLimit;

  // Colors
  const assetColor =
    selectedAsset === "bitcoin"
      ? "#F7931A"
      : selectedAsset === "gold"
      ? "#D4AF37"
      : "#2E7D32";
  const barColor = isOverLimit ? "#D32F2F" : assetColor;

  const AssetTab = ({ id, label }: { id: AssetType; label: string }) => (
    <TouchableOpacity
      style={[styles.tab, selectedAsset === id && styles.activeTab]}
      onPress={() => setSelectedAsset(id)}
    >
      <Text
        style={[styles.tabText, selectedAsset === id && styles.activeTabText]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* HEADER */}
      <View style={styles.header}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            width: "100%",
            alignItems: "center",
            marginBottom: 15,
          }}
        >
          <Text style={styles.headerTitle}>Money Accumulator</Text>
          <TouchableOpacity onPress={() => navigation.navigate("Settings")}>
            <Ionicons name="settings-outline" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <View style={styles.tabContainer}>
          <AssetTab id="nasdaq" label="NASDAQ" />
          <AssetTab id="sp500" label="S&P 500" />
          <AssetTab id="gold" label="Gold" />
          <AssetTab id="bitcoin" label="Bitcoin" />
        </View>

        {/* SUMMARY CARDS */}
        <View style={styles.summaryRow}>
          <View
            style={[
              styles.summaryCard,
              { backgroundColor: "#E8F5E9", borderColor: "#C8E6C9" },
            ]}
          >
            <Text style={[styles.summaryLabel, { color: "#2E7D32" }]}>
              Wealth Created
            </Text>
            <Text style={[styles.summaryValue, { color: "#2E7D32" }]}>
              ${totalCreated.toFixed(0)}
            </Text>
          </View>

          <View
            style={[
              styles.summaryCard,
              { backgroundColor: "#FFEBEE", borderColor: "#FFCDD2" },
            ]}
          >
            <Text style={[styles.summaryLabel, { color: "#C62828" }]}>
              Wealth Missed
            </Text>
            <Text style={[styles.summaryValue, { color: "#C62828" }]}>
              ${totalLost.toFixed(0)}
            </Text>
          </View>
        </View>

        {/* MONTHLY LIMIT BAR */}
        <TouchableOpacity
          style={styles.limitContainer}
          onPress={() => {
            setTempLimit(monthlyLimit.toString());
            setShowLimitModal(true);
          }}
        >
          <View style={styles.limitRow}>
            <Text style={styles.limitTitle}>Monthly Gains Missed</Text>
            <Text style={styles.limitValues}>
              ${isMarketDown ? "0" : monthlyStats.missedGains.toFixed(0)} / $
              {monthlyLimit}
            </Text>
          </View>

          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${progressPercent * 100}%`,
                  backgroundColor: barColor,
                },
              ]}
            />
          </View>

          <Text style={styles.limitSubtext}>
            {isMarketDown ? (
              <Text>
                Good timing! By spending now, you{" "}
                <Text style={{ fontWeight: "bold", color: "#4CAF50" }}>
                  avoided a ${Math.abs(monthlyStats.missedGains).toFixed(2)}{" "}
                  market loss
                </Text>
                .
              </Text>
            ) : (
              <Text>
                You wasted{" "}
                <Text style={{ fontWeight: "bold", color: "#333" }}>
                  ${monthlyStats.spent.toFixed(0)}
                </Text>{" "}
                principal to lose{" "}
                <Text style={{ fontWeight: "bold", color: barColor }}>
                  ${monthlyStats.missedGains.toFixed(2)}
                </Text>{" "}
                in growth.
              </Text>
            )}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadData} />
        }
      >
        {/* CHARTS */}
        {expensesOnly.length > 0 && (
          <View style={styles.chartContainer}>
            <Text style={styles.sectionTitle}>Leakage Sources</Text>
            <PieChart
              data={getCategoryData(expenses, selectedAsset)}
              width={SCREEN_WIDTH - 40}
              height={200}
              chartConfig={{
                color: (opacity = 1) => `rgba(0,0,0, ${opacity})`,
              }}
              accessor={"population"}
              backgroundColor={"transparent"}
              paddingLeft={"15"}
              absolute
            />
          </View>
        )}

        {getTrendData(expenses, selectedAsset) && (
          <View style={styles.chartContainer}>
            <Text style={styles.sectionTitle}>Leakage Trend</Text>
            <LineChart
              data={getTrendData(expenses, selectedAsset)!}
              width={SCREEN_WIDTH - 40}
              height={220}
              chartConfig={{
                backgroundColor: "#fff",
                backgroundGradientFrom: "#fff",
                backgroundGradientTo: "#fff",
                decimalPlaces: 0,
                color: (opacity = 1) => "#D32F2F",
                labelColor: () => `#333`,
              }}
              bezier
            />
          </View>
        )}

        {/* LIST */}
        <View style={styles.listContainer}>
          <Text style={styles.sectionTitle}>History</Text>
          {expenses.map((item) => {
            const isSaving = item.type === "saving";
            const isRecurring = item.isRecurring;
            const val = item.calculatedValues[selectedAsset] || 0;

            // Border Color Logic
            let borderColor = "transparent";
            if (isSaving) borderColor = "#4CAF50";
            else if (isRecurring) borderColor = "#7B1FA2";

            return (
              <View
                key={item.id}
                style={[
                  styles.expenseCard,
                  borderColor !== "transparent" && {
                    borderLeftWidth: 4,
                    borderLeftColor: borderColor,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <View>
                    <View
                      style={{ flexDirection: "row", alignItems: "center" }}
                    >
                      <Text style={styles.category}>{item.category}</Text>
                      {/* VAMPIRE BADGE */}
                      {isRecurring && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>MONTHLY</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.date}>
                      {item.date.toLocaleDateString()}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => handleDelete(item.id)}>
                    <Ionicons name="trash-outline" size={20} color="#ff4444" />
                  </TouchableOpacity>
                </View>

                <View style={styles.valuesContainer}>
                  <Text
                    style={[
                      styles.spentValue,
                      isSaving && { color: "#4CAF50" },
                    ]}
                  >
                    {isSaving ? "Saved" : "Spent"} ${item.amount.toFixed(2)}
                    {isRecurring && (
                      <Text style={{ fontSize: 12, color: "#999" }}>/mo</Text>
                    )}
                  </Text>

                  <Text
                    style={[
                      styles.investedValue,
                      { color: isSaving ? "#4CAF50" : assetColor },
                    ]}
                  >
                    {isSaving ? "+" : ""}${val.toFixed(2)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* FAKE AD */}
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          paddingBottom: 5,
        }}
      >
        <FakeBannerAd />
      </View>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { bottom: 80 }]}
        onPress={() => navigation.navigate("AddExpense")}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* MODAL */}
      <Modal visible={showLimitModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Set Monthly Gain Limit</Text>
            <Text style={styles.modalSub}>
              How much pure market growth are you willing to lose this month?
            </Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="numeric"
              value={tempLimit}
              onChangeText={setTempLimit}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowLimitModal(false)}
              >
                <Text style={styles.modalBtnTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnSave}
                onPress={() => {
                  setMonthlyLimit(parseFloat(tempLimit) || 100);
                  setShowLimitModal(false);
                }}
              >
                <Text style={styles.modalBtnTextSave}>Set Limit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F2F4F8" },
  header: {
    backgroundColor: "#fff",
    padding: 20,
    paddingTop: 60,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 5,
    alignItems: "center",
  },

  tabContainer: {
    flexDirection: "row",
    marginBottom: 20,
    backgroundColor: "#f0f0f0",
    borderRadius: 20,
    padding: 4,
  },
  tab: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16 },
  activeTab: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: { fontSize: 12, fontWeight: "600", color: "#999" },
  activeTabText: { color: "#333" },

  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#333" },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  summaryCard: {
    width: "48%",
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 5,
  },
  summaryValue: { fontSize: 22, fontWeight: "bold" },

  limitContainer: {
    width: "100%",
    marginTop: 20,
    backgroundColor: "#FAFAFA",
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#eee",
  },
  limitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  limitTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#555",
    textTransform: "uppercase",
  },
  limitValues: { fontSize: 12, fontWeight: "700", color: "#333" },
  progressBarBg: {
    height: 10,
    backgroundColor: "#E0E0E0",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", borderRadius: 5 },
  limitSubtext: {
    fontSize: 12,
    color: "#666",
    marginTop: 8,
    textAlign: "center",
  },

  chartContainer: { padding: 20, alignItems: "center" },
  listContainer: { padding: 20 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginBottom: 15,
    alignSelf: "flex-start",
  },

  expenseCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  category: { fontSize: 16, fontWeight: "700", color: "#333" },
  date: { fontSize: 12, color: "#999" },

  // Badge Styles
  badge: {
    backgroundColor: "#F3E5F5",
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: { fontSize: 10, color: "#7B1FA2", fontWeight: "bold" },

  valuesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingTop: 10,
  },
  spentValue: { fontSize: 16, color: "#D32F2F", fontWeight: "600" },
  investedValue: { fontSize: 16, fontWeight: "600" },

  fab: {
    position: "absolute",
    bottom: 30,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#007AFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
  },
  fabText: { fontSize: 30, color: "#fff", fontWeight: "bold", marginTop: -2 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    elevation: 10,
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", marginBottom: 10 },
  modalSub: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 20,
  },
  modalInput: {
    width: "100%",
    height: 50,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 18,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
  },
  modalBtnCancel: { flex: 1, padding: 15, alignItems: "center" },
  modalBtnSave: {
    flex: 1,
    backgroundColor: "#007AFF",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
  },
  modalBtnTextCancel: { color: "#666", fontWeight: "bold" },
  modalBtnTextSave: { color: "#fff", fontWeight: "bold" },
});
