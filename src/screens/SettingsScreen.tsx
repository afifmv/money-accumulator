import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { auth } from "../firebaseConfig";
import { deleteUser, signOut } from "firebase/auth"; // Added signOut
import { deleteAllUserData } from "../services/expenseService";

export default function SettingsScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account?",
      "This will permanently wipe all your data. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Everything",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              console.log("Starting data wipe...");
              // 1. Delete Firestore Data
              await deleteAllUserData();
              console.log("Data wipe complete.");

              // 2. Delete Auth Account
              if (auth.currentUser) {
                console.log("Deleting user account...");
                await deleteUser(auth.currentUser);
              }

              Alert.alert("Success", "Account deleted.");
              // Navigation will automatically reset when auth state changes in App.tsx
              // But just in case, we can force a reset if needed.
            } catch (error: any) {
              console.error("Delete Error:", error);

              // Specific handling for "Requires Recent Login"
              if (error.code === "auth/requires-recent-login") {
                Alert.alert(
                  "Security Check Required",
                  "For security, please close the app and reopen it before deleting your account."
                );
              } else {
                Alert.alert(
                  "Error",
                  "Could not delete account. Please try again."
                );
              }
            } finally {
              // THIS IS THE FIX: Always stop the spinner
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Settings & Legal</Text>

      {/* 1. Legal Disclaimer */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Disclaimer</Text>
        <Text style={styles.text}>
          This application is for informational purposes only. Calculations are
          hypothetical projections based on historical data.
        </Text>
        <Text style={[styles.text, { marginTop: 10 }]}>
          Past performance is not indicative of future results. Not financial
          advice.
        </Text>
      </View>

      {/* 2. App Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.text}>Version: 1.0.0</Text>
        <Text style={styles.text}>
          User ID: {auth.currentUser?.uid?.slice(0, 10) || "Anonymous"}...
        </Text>
      </View>

      {/* 3. Danger Zone */}
      <View style={[styles.section, { borderBottomWidth: 0 }]}>
        <Text style={[styles.sectionTitle, { color: "#D32F2F" }]}>
          Danger Zone
        </Text>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDeleteAccount}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.deleteButtonText}>
              Delete My Account & Data
            </Text>
          )}
        </TouchableOpacity>
        <Text style={styles.subtext}>
          Required by Apple Guidelines 5.1.1(v)
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: "#F2F4F8", padding: 20 },
  header: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#333",
    marginTop: 10,
  },

  section: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10,
    color: "#333",
    textTransform: "uppercase",
  },
  text: { fontSize: 14, color: "#666", lineHeight: 22 },

  deleteButton: {
    backgroundColor: "#D32F2F",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 5,
  },
  deleteButtonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  subtext: { fontSize: 12, color: "#999", marginTop: 10, textAlign: "center" },
});
