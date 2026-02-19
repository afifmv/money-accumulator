import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  FlatList,
  TouchableWithoutFeedback,
  Switch, // Imported for the subscription toggle
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { calculateAllGrowth } from "../services/marketService";
import { addExpenseToDb, getExpensesFromDb } from "../services/expenseService";

export default function AddExpenseScreen() {
  const navigation = useNavigation<any>();

  // State: Transaction Type ('expense' = Red/Lost, 'saving' = Green/Won)
  const [transactionType, setTransactionType] = useState<"expense" | "saving">(
    "expense"
  );

  // State: Is this a monthly subscription?
  const [isRecurring, setIsRecurring] = useState(false);

  // Form State
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");

  // Autocomplete State
  const [existingCategories, setExistingCategories] = useState<string[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  // UI State
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");

  // Load categories on mount
  useEffect(() => {
    const loadCategories = async () => {
      const expenses = await getExpensesFromDb();
      const uniqueCats = Array.from(
        new Set(expenses.map((e) => e.category.trim()))
      ).sort();
      setExistingCategories(uniqueCats);
      setFilteredCategories(uniqueCats);
    };
    loadCategories();
  }, []);

  const handleCategoryChange = (text: string) => {
    setCategory(text);
    setShowDropdown(true);
    if (text) {
      const filtered = existingCategories.filter((c) =>
        c.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredCategories(filtered);
    } else {
      setFilteredCategories(existingCategories);
    }
  };

  const handleSelectCategory = (cat: string) => {
    setCategory(cat);
    setShowDropdown(false);
    Keyboard.dismiss();
  };

  const handleSave = async () => {
    if (!amount || !category) {
      Alert.alert("Missing Info", "Please enter an amount and a category.");
      return;
    }
    Keyboard.dismiss();
    setLoading(true);

    try {
      setStatusText(
        isRecurring ? "Projecting annual impact..." : "Calculating potential..."
      );
      const numAmount = parseFloat(amount);

      // 1. Calculate Growth (Pass isRecurring flag)
      // If recurring, it calculates based on numAmount * 12
      const marketResult = await calculateAllGrowth(numAmount, isRecurring);

      if (!marketResult.success || !marketResult.data) {
        throw new Error("Market fetch failed");
      }

      // 2. Type Casting for Safety
      const safeCalculatedValues = marketResult.data as {
        nasdaq: number;
        sp500: number;
        gold: number;
        bitcoin: number;
      };

      // 3. Save to Database
      addExpenseToDb({
        type: transactionType,
        isRecurring: isRecurring,
        amount: numAmount,
        category: category.trim(),
        description: description,
        calculatedValues: safeCalculatedValues,
        date: new Date(),
      }).catch((err) => console.error("Background Save Error:", err));

      setLoading(false);

      // 4. Handle Navigation/Success
      if (transactionType === "saving") {
        const message = isRecurring
          ? "You just killed a subscription vampire! Massive future wealth secured."
          : "You just secured future wealth. Keep it up!";

        Alert.alert("Great Job!", message);
        navigation.goBack();
      } else {
        navigation.navigate("Result", {
          amount: numAmount,
          allValues: marketResult.data,
        });
      }
    } catch (error) {
      setLoading(false);
      Alert.alert(
        "Error",
        "Could not calculate data. Please check internet connection."
      );
    }
  };

  // Dynamic Styles based on "Spent" vs "Resisted"
  const isSaving = transactionType === "saving";
  const mainColor = isSaving ? "#2E7D32" : "#D32F2F";

  return (
    <TouchableWithoutFeedback
      onPress={() => {
        setShowDropdown(false);
        Keyboard.dismiss();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        {/* TOP TOGGLE: SPENT vs RESISTED */}
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.toggleBtn, !isSaving && styles.toggleBtnActiveRed]}
            onPress={() => setTransactionType("expense")}
          >
            <Text
              style={[styles.toggleText, !isSaving && styles.toggleTextActive]}
            >
              I Spent
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, isSaving && styles.toggleBtnActiveGreen]}
            onPress={() => setTransactionType("saving")}
          >
            <Text
              style={[styles.toggleText, isSaving && styles.toggleTextActive]}
            >
              I Resisted
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.header, { color: mainColor }]}>
          {isSaving ? "Future Wealth Secured" : "New Expense"}
        </Text>

        {/* AMOUNT INPUT */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Amount ($)</Text>
          <TextInput
            style={[styles.inputLarge, { color: mainColor }]}
            placeholder="0.00"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />
        </View>

        {/* RECURRING SWITCH (VAMPIRE TRACKER) */}
        <View style={styles.rowInput}>
          <Text style={styles.label}>Is this a monthly subscription?</Text>
          <Switch
            value={isRecurring}
            onValueChange={setIsRecurring}
            trackColor={{
              false: "#767577",
              true: isSaving ? "#81C784" : "#EF9A9A",
            }}
            thumbColor={isRecurring ? mainColor : "#f4f3f4"}
          />
        </View>

        {/* CATEGORY INPUT */}
        <View style={[styles.inputGroup, { zIndex: 10 }]}>
          <Text style={styles.label}>Category</Text>
          <View>
            <TextInput
              style={styles.input}
              placeholder={isSaving ? "e.g. Cancelled Netflix" : "e.g. Netflix"}
              value={category}
              onChangeText={handleCategoryChange}
              onFocus={() => setShowDropdown(true)}
            />
            {/* DROPDOWN */}
            {showDropdown && filteredCategories.length > 0 && (
              <View style={styles.dropdown}>
                <FlatList
                  data={filteredCategories}
                  keyExtractor={(item) => item}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.dropdownItem}
                      onPress={() => handleSelectCategory(item)}
                    >
                      <Text style={styles.dropdownText}>{item}</Text>
                    </TouchableOpacity>
                  )}
                  style={{ maxHeight: 150 }}
                />
              </View>
            )}
          </View>
        </View>

        {/* DESCRIPTION INPUT */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder={isSaving ? "Why did you resist?" : "What was it for?"}
            value={description}
            onChangeText={setDescription}
          />
        </View>

        {/* SAVE BUTTON */}
        <TouchableOpacity
          style={[
            styles.button,
            { backgroundColor: mainColor },
            loading && styles.buttonDisabled,
          ]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <ActivityIndicator color="#fff" style={{ marginRight: 10 }} />
              <Text style={styles.buttonText}>{statusText}</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>
              {isSaving ? "Secure Wealth" : "Analyze Loss"}
            </Text>
          )}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20, paddingTop: 60 },
  header: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },

  // Toggle Styles
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: "#f0f0f0",
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
  },
  toggleBtnActiveRed: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    elevation: 2,
  },
  toggleBtnActiveGreen: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    elevation: 2,
  },
  toggleText: { fontSize: 16, fontWeight: "600", color: "#999" },
  toggleTextActive: { color: "#333", fontWeight: "bold" },

  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, color: "#666", marginBottom: 8, fontWeight: "600" },

  // Switch Row Style
  rowInput: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    backgroundColor: "#FAFAFA",
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
  },

  input: {
    backgroundColor: "#f5f5f5",
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#eee",
  },
  inputLarge: {
    backgroundColor: "#f5f5f5",
    padding: 15,
    borderRadius: 10,
    fontSize: 32,
    fontWeight: "bold",
    borderWidth: 1,
    borderColor: "#eee",
  },

  dropdown: {
    position: "absolute",
    top: 55,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    elevation: 5,
    zIndex: 100,
  },
  dropdownItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  dropdownText: { fontSize: 16, color: "#333" },

  button: {
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
    marginTop: 10,
  },
  buttonDisabled: { backgroundColor: "#ccc" },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
