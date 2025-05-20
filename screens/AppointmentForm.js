import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator, // Import ActivityIndicator
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { collection, addDoc } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import moment from "moment";
import Colors from "../constants/Colors";
import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Entypo from "@expo/vector-icons/Entypo";
import { FontAwesome, FontAwesome5 } from "@expo/vector-icons";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";

const reminderOptions = ["30 minutes before", "1 hour before", "1 day before"];

export default function AddAppointment({ navigation }) {
  const [formData, setFormData] = useState({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // New state for loading

  const onChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Authentication Required", "Please log in first.");
      return;
    }

    if (
      !formData?.title ||
      !formData?.location ||
      !formData?.date ||
      !formData?.time
    ) {
      Alert.alert("Incomplete Form", "Please fill in all required fields.");
      return;
    }

    setIsLoading(true); // Set loading to true before saving

    const newAppointment = {
      ...formData,
      date: moment(formData.date).format("YYYY-MM-DD"),
      time: moment(formData.time).format("h:mm A"),
      reminder: formData?.reminder || "30 minutes before",
      createdAt: new Date(),
      userId: user.uid,
    };

    try {
      await addDoc(
        collection(db, "users", user.uid, "appointments"),
        newAppointment
      );
      Alert.alert("Success", "Appointment saved.");
      navigation.goBack();
    } catch (error) {
      console.error("Error saving appointment:", error); // Log the error for debugging
      Alert.alert("Error", "Failed to save appointment: " + error.message);
    } finally {
      setIsLoading(false); // Set loading to false after saving (whether success or error)
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Add Appointment</Text>

      <View style={styles.inputGroup}>
        <MaterialIcons name="title" size={24} style={styles.icons} />
        <TextInput
          style={styles.input}
          placeholder="Title"
          value={formData?.title || ""}
          onChangeText={(text) => onChange("title", text)}
        />
      </View>

      <View style={styles.dateInputGroup}>
        <TouchableOpacity
          style={[styles.inputGroup, { flex: 1 }]}
          onPress={() => setShowDatePicker(true)}
        >
          <Ionicons name="calendar-outline" size={24} style={styles.icons} />
          <Text style={styles.text}>
            {formData?.date
              ? moment(formData.date).format("YYYY-MM-DD")
              : "Select Date"}
          </Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={formData?.date ? new Date(formData.date) : new Date()}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              if (selectedDate) onChange("date", selectedDate);
              setShowDatePicker(false);
            }}
          />
        )}

        <TouchableOpacity
          style={[styles.inputGroup, { flex: 1 }]}
          onPress={() => setShowTimePicker(true)}
        >
          <Ionicons name="timer-outline" size={24} style={styles.icons} />
          <Text style={styles.text}>
            {formData?.time
              ? moment(formData.time).format("h:mm A")
              : "Select Time"}
          </Text>
        </TouchableOpacity>
        {showTimePicker && (
          <DateTimePicker
            value={formData?.time ? new Date(formData.time) : new Date()}
            mode="time"
            display="default"
            onChange={(event, selectedTime) => {
              if (selectedTime) onChange("time", selectedTime);
              setShowTimePicker(false);
            }}
          />
        )}
      </View>

      <View style={styles.inputGroup}>
        <Entypo name="location" size={24} style={styles.icons} />
        <TextInput
          style={styles.input}
          placeholder="Location"
          value={formData?.location || ""}
          onChangeText={(text) => onChange("location", text)}
        />
      </View>

      <View style={styles.inputGroup}>
        <FontAwesome6 name="user-doctor" size={24} style={styles.icons} />
        <TextInput
          style={styles.input}
          placeholder="Doctor's Name (Optional)"
          value={formData?.doctorName || ""}
          onChangeText={(text) => onChange("doctorName", text)}
        />
      </View>

      <View style={styles.inputGroup}>
        <FontAwesome5 name="notes-medical" size={24} style={styles.icons} />
        <TextInput
          style={styles.input}
          placeholder="Notes (Optional)"
          value={formData?.notes || ""}
          multiline
          onChangeText={(text) => onChange("notes", text)}
        />
      </View>

      <Text style={styles.label}>Reminder</Text>
      <View style={styles.reminderContainer}>
        {reminderOptions.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.reminderOption,
              formData?.reminder === option && {
                backgroundColor: Colors.PRIMARY,
              },
            ]}
            onPress={() => onChange("reminder", option)}
          >
            <Text
              style={[
                styles.reminderText,
                formData?.reminder === option && { color: "#fff" },
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.saveButton}
        onPress={handleSave}
        disabled={isLoading} // Disable button when loading
      >
        <View style={styles.buttonTextContainer}>
          {isLoading ? (
            <ActivityIndicator color="#fff" /> // Show loading indicator
          ) : (
            <>
              <Entypo name="save" size={24} color="white" />
              <Text style={styles.saveButtonText}> Save Appointment</Text>
            </>
          )}
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 25,
  },
  header: {
    fontSize: 25,
    fontWeight: "bold",
    color: Colors.PRIMARY,
  },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.LIGHT_GRAY,
    backgroundColor: "white",
    marginTop: 10,
  },
  icons: {
    color: Colors.PRIMARY,
    borderRightWidth: 1,
    paddingRight: 10,
    borderRightColor: Colors.GRAY,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },
  dateInputGroup: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  text: {
    fontSize: 16,
    padding: 5,
    flex: 1,
    marginLeft: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: Colors.PRIMARY,
    marginTop: 10,
  },
  reminderContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  reminderOption: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.LIGHT_GRAY,
    backgroundColor: "white",
  },
  reminderText: {
    fontSize: 14,
    color: Colors.PRIMARY,
  },
  saveButton: {
    backgroundColor: Colors.PRIMARY,
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonTextContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
