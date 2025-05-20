import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Colors from "./../constants/Colors"; // Assuming Colors is accessible

const pill = require("../assets/pill.png"); // Make sure this path is correct

const MedicationBanner = ({ medication }) => {
  if (!medication) {
    return (
      <Text style={styles.noMedicationText}>No medications for today.</Text>
    );
  }

  // Determine the dose unit dynamically if needed,
  // or pass it directly in the 'medication' prop if it's already structured that way.
  // For simplicity, we'll assume medication.dose already includes the unit (e.g., "1 pill").
  // If you want to dynamically determine "pill", "ml", "drop", etc.,
  // you'd need to pass `medication.type` and implement a similar logic as in AddMedicationForm.

  return (
    <View style={styles.medicationBanner}>
      <View style={styles.imageContainer}>
        <Image source={pill} style={styles.medicationIcon} />
      </View>
      <View style={styles.medicationDetails}>
        <Text style={styles.medicationDose}>{medication.dose}</Text>
        <Text style={styles.medicationName}>{medication.name}</Text>
        <View style={styles.medicationTime}>
          <MaterialIcons name="access-time-filled" size={20} color="black" />
          <Text style={styles.medicationTimeText}>
            {medication.reminder}
          </Text>{" "}
          {/* Using reminder for time */}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  medicationBanner: {
    height: 122.2,
    backgroundColor: "#eef0f4",
    padding: 20,
    borderRadius: 35,
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  imageContainer: {
    backgroundColor: "white",
    width: 90,
    height: 90,
    borderRadius: 22,
    justifyContent: "center", // Center the image vertically
    alignItems: "center", // Center the image horizontally
  },
  medicationIcon: {
    width: 46.3,
    height: 53.4,
    resizeMode: "contain",
  },
  medicationDetails: {
    flex: 1,
  },
  medicationDose: {
    fontSize: 15,
    color: "black",
  },
  medicationName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "black",
  },
  medicationTime: {
    fontSize: 15,
    color: "black",
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: 5,
  },
  medicationTimeText: {
    // Added specific style for time text to prevent overriding MaterialIcons color
    fontSize: 15,
    color: "black",
  },
  noMedicationText: {
    textAlign: "center",
    color: "#888",
    fontSize: 16,
    marginTop: 10,
  },
});

export default MedicationBanner;
