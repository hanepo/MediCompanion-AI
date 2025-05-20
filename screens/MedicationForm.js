import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  doc,
  setDoc,
  collection,
  writeBatch, // Import writeBatch
  query, // Import query
  where, // Import where
  getDocs, // Import getDocs
} from "firebase/firestore";
import RNDateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import { useState } from "react";
import {
  Alert,
  FlatList,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator, // Import ActivityIndicator
} from "react-native";
import { auth, db } from "../firebaseConfig";
import { TypeList, WhenToTake } from "../constants/Options";
import {
  formatDate,
  formatDateForText,
  formatTime,
} from "../service/ConvertDateTime";
import Colors from "./../constants/Colors";
import moment from "moment"; // Import moment for date calculations
import { useNavigation } from "@react-navigation/native";

const addMedicationBanner = require("../assets/add-medication-banner.png");

export default function AddMedicationForm() {
  const navigation = useNavigation();

  const [formData, setFormData] = useState({});
  const [showStartDate, setShowStartDate] = useState(false);
  const [showEndDate, setShowEndDate] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // New state for loading

  const onHandleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getDoseUnitText = () => {
    switch (formData?.type?.name) {
      case "Tablet":
        return "Pill(s)";
      case "Capsules":
        return "Pill(s)";
      case "Drops":
        return "Drop(s)";
      case "Syrup (ml)":
        return "ml";
      case "Syrup (spoon)":
        return "spoon(s)";
      case "Injection":
        return "Shots";
      case "Other":
        return "Time(s)";
      default:
        return "Time(s)";
    }
  };

  const SaveMedication = async () => {
    const user = auth.currentUser;

    if (!user) {
      Alert.alert(
        "Authentication Required",
        "Please log in to add medication."
      );
      return;
    }

    if (
      !formData?.name ||
      !formData?.type ||
      !formData?.dose ||
      !formData?.startDate || // Now required
      !formData?.endDate || // Now required
      !formData?.reminder
    ) {
      Alert.alert("Incomplete Form", "Please fill in all fields.");
      return;
    }

    setIsLoading(true); // Set loading to true before saving

    try {
      const batch = writeBatch(db);
      const medicationsRef = collection(db, "users", user.uid, "medications");

      // Generate a single unique ID for this medication series
      const newMedicationId = doc(medicationsRef).id;

      // Calculate the number of days between start and end date
      const startDate = moment(formData.startDate);
      const endDate = moment(formData.endDate);
      const daysDifference = endDate.diff(startDate, "days") + 1; // +1 to include the end date

      // Ensure that reminder time is a valid Date object for moment formatting
      const reminderTimeMoment = moment(formData.reminder, "h:mm A");

      // Get the dose unit text based on the selected type
      const doseUnit = getDoseUnitText();
      const formattedDose = `${formData.dose} ${doseUnit}`; // Combine dose and unit

      // Generate medications for the specified duration (up to 30 days as a common practice)
      for (let i = 0; i < Math.min(daysDifference, 30); i++) {
        const futureDate = moment(formData.startDate)
          .add(i, "days")
          .format("YYYY-MM-DD");

        const newMedicationDocRef = doc(medicationsRef); // Let Firestore generate a new ID for each daily entry

        batch.set(newMedicationDocRef, {
          medicationId: newMedicationId, // Use the common ID for the series
          name: formData.name,
          type: formData.type,
          dose: formattedDose, // Save the formatted dose here
          when: formData.when,
          date: futureDate, // Store the date for each entry
          time: reminderTimeMoment.format("h:mm A"), // Store formatted time
          taken: false, // Default to not taken
          userId: user.uid,
          createdAt: new Date(),
          docId: newMedicationDocRef.id,
        });
      }

      // --- Logic to delete old medications (optional, but good for cleanup) ---
      const thirtyDaysAgo = moment().subtract(30, "days").format("YYYY-MM-DD");

      const oldMedicationsQuery = query(
        medicationsRef,
        where("date", "<", thirtyDaysAgo)
      );

      const oldMedicationsSnapshot = await getDocs(oldMedicationsQuery);
      oldMedicationsSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      // --- End of cleanup logic ---

      await batch.commit();

      Alert.alert("Success", "Medication reminder(s) added and scheduled."); // Clear form
      navigation.goBack();
    } catch (e) {
      console.error("Error saving medication:", e);
      Alert.alert("Error", "Failed to save medication: " + e.message);
    } finally {
      setIsLoading(false); // Set loading to false after saving (whether success or error)
    }
  };

  return (
    <View style={{ padding: 25 }}>
      <ImageBackground source={addMedicationBanner} />
      <Text style={styles.header}>Add New Medication</Text>

      {/* Medicine Name */}
      <View style={styles.inputGroup}>
        <AntDesign
          name="medicinebox"
          size={24}
          color="black"
          style={styles.icons}
        />
        <TextInput
          placeholder="Medicine Name"
          style={styles.textInput}
          value={formData?.name || ""}
          onChangeText={(value) => onHandleInputChange("name", value)}
        />
      </View>

      {/* Type List */}
      <FlatList
        data={TypeList}
        horizontal
        style={{ marginTop: 5 }}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.inputGroup,
              { marginRight: 10 },
              {
                backgroundColor:
                  item.name === formData?.type?.name ? Colors.PRIMARY : "white",
              },
            ]}
            onPress={() => onHandleInputChange("type", item)}
          >
            <Text
              style={[
                styles.typeText,
                {
                  color:
                    item.name === formData?.type?.name
                      ? "white"
                      : Colors.PRIMARY,
                },
              ]}
            >
              {item.name}
            </Text>
          </TouchableOpacity>
        )}
        keyExtractor={(item) => item.name}
      />

      {/* Dose Input */}
      <View style={styles.inputGroup}>
        <Ionicons
          name="eyedrop-outline"
          size={24}
          color="black"
          style={styles.icons}
        />
        <TextInput
          placeholder="Dose Ex. 2, 5ml"
          style={styles.textInput}
          value={formData?.dose || ""}
          onChangeText={(value) => onHandleInputChange("dose", value)}
        />
        <Text
          style={{
            borderLeftWidth: 1,
            borderColor: Colors.GRAY,
            marginLeft: 20,
            paddingHorizontal: 20,
            justifyContent: "flex-start",
            color: Colors.PRIMARY,
          }}
        >
          {getDoseUnitText()}
        </Text>
      </View>

      {/* When to Take Dropdown */}
      <View style={styles.inputGroup}>
        <Ionicons
          name="hourglass-outline"
          size={24}
          color="black"
          style={styles.icons}
        />
        <Picker
          selectedValue={formData?.when}
          onValueChange={(itemValue) => onHandleInputChange("when", itemValue)}
          style={{ marginLeft: 5, width: "90%" }}
        >
          <Picker.Item label="Select Timing" value={null} />
          {WhenToTake.map((item, index) => (
            <Picker.Item key={index} label={item} value={item} />
          ))}
        </Picker>
      </View>

      {/* Start and End Date */}
      <View style={styles.dateInputGroup}>
        <TouchableOpacity
          style={[styles.inputGroup, { flex: 1 }]}
          onPress={() => setShowStartDate(true)}
        >
          <Ionicons name="calendar-outline" size={24} style={styles.icons} />
          <Text style={styles.text}>
            {formatDateForText(formData?.startDate) || "Start Date"}
          </Text>
        </TouchableOpacity>
        {showStartDate && (
          <RNDateTimePicker
            minimumDate={new Date()}
            onChange={(event, date) => {
              if (date) {
                onHandleInputChange("startDate", formatDate(date));
              }
              setShowStartDate(false);
            }}
            value={
              formData?.startDate ? new Date(formData.startDate) : new Date()
            }
          />
        )}

        <TouchableOpacity
          style={[styles.inputGroup, { flex: 1 }]}
          onPress={() => setShowEndDate(true)}
        >
          <Ionicons name="calendar" size={24} style={styles.icons} />
          <Text style={styles.text}>
            {formatDateForText(formData?.endDate) || "End Date"}
          </Text>
        </TouchableOpacity>
        {showEndDate && (
          <RNDateTimePicker
            minimumDate={
              formData?.startDate ? new Date(formData.startDate) : new Date()
            } // End date cannot be before start date
            onChange={(event, date) => {
              if (date) {
                onHandleInputChange("endDate", formatDate(date));
              }
              setShowEndDate(false);
            }}
            value={formData?.endDate ? new Date(formData.endDate) : new Date()}
          />
        )}
      </View>

      {/* Reminder Time */}
      <View style={styles.dateInputGroup}>
        <TouchableOpacity
          style={[styles.inputGroup, { flex: 1 }]}
          onPress={() => setShowTimePicker(true)}
        >
          <Ionicons name="timer-outline" size={24} style={styles.icons} />
          <Text style={styles.text}>
            {formData?.reminder || "Select Reminder Time"}
          </Text>
        </TouchableOpacity>
      </View>
      {showTimePicker && (
        <RNDateTimePicker
          mode="time"
          onChange={(event, date) => {
            if (date) {
              onHandleInputChange("reminder", formatTime(date));
            }
            setShowTimePicker(false);
          }}
          value={
            formData?.reminder
              ? moment(formData.reminder, "h:mm A").toDate()
              : new Date()
          } // Use existing time if available
        />
      )}

      {/* Submit Button */}
      <TouchableOpacity
        style={[styles.buttonStyle, { marginTop: 15 }]}
        onPress={SaveMedication}
        disabled={isLoading} // Disable button when loading
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" /> // Show loading indicator
        ) : (
          <Text style={styles.buttonTextStyle}>Add New Reminder</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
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
  textInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },
  icons: {
    color: Colors.PRIMARY,
    borderRightWidth: 1,
    paddingRight: 10,
    borderRightColor: Colors.GRAY,
  },
  typeText: {
    fontSize: 16,
  },
  text: {
    fontSize: 16,
    padding: 5,
    flex: 1,
    marginLeft: 10,
  },
  dateInputGroup: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  buttonStyle: {
    padding: 15,
    backgroundColor: Colors.PRIMARY,
    borderRadius: 15,
    width: "100%",
  },
  buttonTextStyle: {
    fontSize: 17,
    color: "white",
    textAlign: "center",
  },
});
