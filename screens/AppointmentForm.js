import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { doc, setDoc, collection, addDoc } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import moment from "moment";

const AddAppointment = ({ navigation }) => {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [location, setLocation] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [notes, setNotes] = useState("");
  const [reminder, setReminder] = useState("30 minutes before");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const handleSave = async () => {
    if (!title || !location) {
      alert("Please fill in the required fields.");
      return;
    }

    const newAppointment = {
      title,
      date: moment(date).format("YYYY-MM-DD"),
      time: moment(time).format("h:mm A"),
      location,
      doctorName,
      notes,
      reminder,
    };

    try {
      const user = auth.currentUser;
      if (user) {
        await addDoc(
          collection(db, "users", user.uid, "appointments"),
          newAppointment
        );
        navigation.goBack(); // Navigate back to the ReminderScreen
      }
    } catch (error) {
      alert("Failed to save appointment: " + error.message);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>📅 Add Appointment</Text>

      {/* Appointment Title */}
      <TextInput
        style={styles.input}
        placeholder="Appointment Title"
        value={title}
        onChangeText={setTitle}
      />

      {/* Date Picker */}
      <TouchableOpacity
        style={styles.input}
        onPress={() => setShowDatePicker(true)}
      >
        <Text>{moment(date).format("YYYY-MM-DD")}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              setDate(selectedDate);
            }
          }}
        />
      )}

      {/* Time Picker */}
      <TouchableOpacity
        style={styles.input}
        onPress={() => setShowTimePicker(true)}
      >
        <Text>{moment(time).format("h:mm A")}</Text>
      </TouchableOpacity>
      {showTimePicker && (
        <DateTimePicker
          value={time}
          mode="time"
          display="default"
          onChange={(event, selectedTime) => {
            setShowTimePicker(false);
            if (selectedTime) {
              setTime(selectedTime);
            }
          }}
        />
      )}

      {/* Location */}
      <TextInput
        style={styles.input}
        placeholder="Location (Clinic/Hospital Name or Address)"
        value={location}
        onChangeText={setLocation}
      />

      {/* Doctor's Name */}
      <TextInput
        style={styles.input}
        placeholder="Doctor's Name (Optional)"
        value={doctorName}
        onChangeText={setDoctorName}
      />

      {/* Notes */}
      <TextInput
        style={styles.input}
        placeholder="Notes (Extra details)"
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      {/* Reminder */}
      <Text style={styles.label}>Set Reminder</Text>
      <View style={styles.reminderContainer}>
        {["30 minutes before", "1 hour before", "1 day before"].map(
          (option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.reminderOption,
                reminder === option && { backgroundColor: "#64C23D" },
              ]}
              onPress={() => setReminder(option)}
            >
              <Text
                style={[
                  styles.reminderText,
                  reminder === option && { color: "#fff" },
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>

      {/* Save Button */}
      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>💾 Save Appointment</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  header: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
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
    borderColor: "#E0E0E0",
  },
  reminderText: {
    fontSize: 14,
  },
  saveButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default AddAppointment;
