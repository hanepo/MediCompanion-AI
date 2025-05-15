import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Image,
} from "react-native";
import globalStyles from "../StyleFolder/stylesheet";

const headerImage = require("../assets/user.png");

// Sample Data (Today's Medications)
const medications = [
  { id: 1, name: "Paracetamol", time: "8:00 AM", status: "Taken" },
  { id: 2, name: "Aspirin", time: "12:00 PM", status: "Missed" },
  { id: 3, name: "Metformin", time: "6:00 PM", status: "Pending" },
];

// Sample Data (Notifications)
const notifications = [
  { id: 1, message: "Paracetamol taken at 8:05 AM", time: "8:05 AM" },
  { id: 2, message: "Aspirin missed at 12:00 PM", time: "12:00 PM" },
];

const CaregiverScreen = () => {
  const [medicationList, setMedicationList] = useState(medications);
  const [notificationList, setNotificationList] = useState(notifications);

  // Handle sending a reminder
  const handleSendReminder = (medication) => {
    Alert.alert(
      "Send Reminder",
      `Send a reminder to take ${medication.name} at ${medication.time}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Send", onPress: () => sendReminder(medication) },
      ]
    );
  };

  const sendReminder = (medication) => {
    // Simulate sending a reminder (e.g., via API call)
    Alert.alert("Reminder Sent", `Reminder sent for ${medication.name}.`);
  };

  // Handle calling the user
  const handleCallUser = () => {
    Alert.alert("Call User", "Call the user to check on them?", [
      { text: "Cancel", style: "cancel" },
      { text: "Call", onPress: () => callUser() },
    ]);
  };

  const callUser = () => {
    // Simulate calling the user (e.g., via phone dialer)
    Alert.alert("Calling User", "Calling the user...");
  };

  // Render Medication Item
  const renderMedicationItem = ({ item }) => (
    <View
      style={[
        styles.medicationItem,
        item.status === "Missed" && styles.missedMedication,
      ]}
    >
      <Text style={styles.medicationName}>{item.name}</Text>
      <Text style={styles.medicationTime}>{item.time}</Text>
      <Text style={styles.medicationStatus}>{item.status}</Text>
      {item.status === "Pending" && (
        <TouchableOpacity
          style={styles.reminderButton}
          onPress={() => handleSendReminder(item)}
        >
          <Text style={styles.reminderButtonText}>Send Reminder</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // Render Notification Item
  const renderNotificationItem = ({ item }) => (
    <View style={styles.notificationItem}>
      <Text style={styles.notificationMessage}>{item.message}</Text>
      <Text style={styles.notificationTime}>{item.time}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#F5F8FC" }}>
      {/* App Bar */}
      <View style={globalStyles.appBar}>
        <Text style={globalStyles.appBarTitle}>Caregiver</Text>
        <Image source={headerImage} style={globalStyles.profileIcon} />
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        {/* User’s Medication Status */}
        <Text style={styles.sectionTitle}>Today’s Medications</Text>
        <FlatList
          data={medicationList}
          renderItem={renderMedicationItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />

        {/* Real-Time Notifications */}
        <Text style={styles.sectionTitle}>Real-Time Notifications</Text>
        <FlatList
          data={notificationList}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />

        {/* Caregiver Actions */}
        <Text style={styles.sectionTitle}>Caregiver Actions</Text>
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleCallUser}
          >
            <Text style={styles.actionButtonText}>Call User</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleSendReminder(medicationList[2])} // Example: Send reminder for the next medication
          >
            <Text style={styles.actionButtonText}>Send Reminder</Text>
          </TouchableOpacity>
        </View>

        {/* User’s Health Insights (Optional) */}
        <Text style={styles.sectionTitle}>Health Insights</Text>
        <View style={styles.insightsContainer}>
          <Text style={styles.insightText}>
            Medication Adherence: <Text style={styles.insightValue}>75%</Text>
          </Text>
          <Text style={styles.insightText}>
            Patterns:{" "}
            <Text style={styles.insightValue}>
              User often forgets morning medication.
            </Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 10,
  },
  medicationItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  missedMedication: {
    borderColor: "#FF5252",
    backgroundColor: "#FFEBEE",
  },
  medicationName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  medicationTime: {
    fontSize: 14,
    color: "#555",
  },
  medicationStatus: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#64C23D",
  },
  reminderButton: {
    backgroundColor: "#64C23D",
    padding: 5,
    borderRadius: 5,
  },
  reminderButtonText: {
    color: "#FFF",
    fontSize: 12,
  },
  notificationItem: {
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  notificationMessage: {
    fontSize: 14,
    color: "#333",
  },
  notificationTime: {
    fontSize: 12,
    color: "#555",
    marginTop: 5,
  },
  actionsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  actionButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    flex: 1,
    marginHorizontal: 5,
    alignItems: "center",
  },
  actionButtonText: {
    color: "#FFF",
    fontWeight: "bold",
  },
  insightsContainer: {
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  insightText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 5,
  },
  insightValue: {
    fontWeight: "bold",
    color: "#2E7D32",
  },
});

export default CaregiverScreen;
