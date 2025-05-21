import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  doc,
  setDoc, // setDoc is imported but not used directly in this snippet, likely for other parts of your app
  collection,
  writeBatch,
  query,
  where,
  getDocs,
  // Make sure to import `deleteDoc` if you implement delete functionality later
  // deleteDoc,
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
  ActivityIndicator,
} from "react-native";
import { auth, db } from "../firebaseConfig";
import { TypeList, WhenToTake } from "../constants/Options";
import {
  formatDate,
  formatDateForText,
  formatTime,
} from "../service/ConvertDateTime";
import Colors from "./../constants/Colors";
import moment from "moment";
import { useNavigation, useRoute } from "@react-navigation/native";

// Import notification service functions
import {
  scheduleMedicationNotification,
  cancelMedicationNotification,
} from "../utils/notificationService";

const addMedicationBanner = require("../assets/add-medication-banner.png");

export default function AddMedicationForm() {
  const navigation = useNavigation();
  const route = useRoute();
  const { medicationId } = route.params || {};

  const [formData, setFormData] = useState({
    startDate: null,
    endDate: null,
    reminder: null,
  });
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [tempPickerDate, setTempPickerDate] = useState(new Date());

  const onHandleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getDoseUnitText = () => {
    switch (formData?.type?.name) {
      case "Tablet":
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

    // Corrected validation: removed the duplicated line
    if (
      !formData?.name ||
      !formData?.type ||
      !formData?.dose ||
      !formData?.startDate ||
      !formData?.endDate ||
      !formData?.reminder
    ) {
      Alert.alert("Incomplete Form", "Please fill in all fields.");
      return;
    }

    const startDateMoment = moment(formData.startDate);
    const endDateMoment = moment(formData.endDate);

    if (endDateMoment.isBefore(startDateMoment)) {
      Alert.alert("Invalid Dates", "End Date cannot be before Start Date.");
      return;
    }

    setIsLoading(true);

    try {
      const batch = writeBatch(db);
      const medicationsRef = collection(db, "users", user.uid, "medications");

      const seriesMedicationId = doc(medicationsRef).id;

      const daysDifference = endDateMoment.diff(startDateMoment, "days") + 1;

      const reminderTimeStr = formData.reminder;
      const reminderTimeMoment = moment(reminderTimeStr, "h:mm A");

      const doseUnit = getDoseUnitText();
      const formattedDose = `${formData.dose} ${doseUnit}`; // Corrected typo: formattedDosed to formattedDose

      const addedMedicationDocRefs = [];

      for (let i = 0; i < Math.min(daysDifference, 30); i++) {
        const futureDate = moment(formData.startDate)
          .add(i, "days")
          .format("YYYY-MM-DD");

        const newMedicationDocRef = doc(medicationsRef);

        const medicationEntryData = {
          seriesMedicationId: seriesMedicationId,
          name: formData.name,
          type: formData.type,
          dose: formattedDose, // Using the corrected variable name
          when: formData.when,
          date: futureDate,
          time: reminderTimeMoment.format("h:mm A"),
          taken: false,
          userId: user.uid,
          createdAt: new Date(),
        };

        batch.set(newMedicationDocRef, medicationEntryData);
        addedMedicationDocRefs.push({
          ref: newMedicationDocRef,
          data: medicationEntryData,
        });
      }

      const thirtyDaysAgo = moment().subtract(30, "days").format("YYYY-MM-DD");
      const oldMedicationsQuery = query(
        medicationsRef,
        where("date", "<", thirtyDaysAgo)
      );
      const oldMedicationsSnapshot = await getDocs(oldMedicationsQuery);
      oldMedicationsSnapshot.forEach((doc) => {
        // if (doc.data().notificationId) {
        //   cancelMedicationNotification(doc.data().notificationId);
        // }
        batch.delete(doc.ref);
      });

      await batch.commit();

      const updateNotificationIdBatch = writeBatch(db);
      const notificationIdsToStore = []; // This was not being used to push to, adding it back for consistency if needed for logging

      for (const { ref, data } of addedMedicationDocRefs) {
        const medicationDateMoment = moment(data.date, "YYYY-MM-DD");
        if (medicationDateMoment.isSameOrAfter(moment(), "day")) {
          const notificationId = await scheduleMedicationNotification({
            firestoreId: ref.id,
            name: data.name,
            time: data.time,
          });

          if (notificationId) {
            updateNotificationIdBatch.update(ref, {
              notificationId: notificationId,
            });
            notificationIdsToStore.push({
              docId: ref.id,
              notificationId: notificationId,
            });
          }
        }
      }

      if (notificationIdsToStore.length > 0) {
        await updateNotificationIdBatch.commit();
        console.log(
          "Updated Firestore with notification IDs:",
          notificationIdsToStore
        );
      }

      Alert.alert("Success", "Medication reminder(s) added and scheduled.");
      navigation.goBack();
    } catch (e) {
      console.error("Error saving medication:", e);
      Alert.alert("Error", "Failed to save medication: " + e.message);
    } finally {
      setIsLoading(false);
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
          onPress={() => {
            setTempPickerDate(
              formData.startDate ? new Date(formData.startDate) : new Date()
            );
            setShowStartDatePicker(true);
          }}
        >
          <Ionicons name="calendar-outline" size={24} style={styles.icons} />
          <Text style={styles.text}>
            {formData.startDate
              ? formatDateForText(formData.startDate)
              : "Start Date"}
          </Text>
        </TouchableOpacity>
        {showStartDatePicker && (
          <RNDateTimePicker
            minimumDate={new Date()}
            onChange={(event, date) => {
              if (date) {
                onHandleInputChange("startDate", formatDate(date));
                if (
                  formData.endDate &&
                  moment(date).isAfter(moment(formData.endDate))
                ) {
                  onHandleInputChange("endDate", null);
                }
              }
              setShowStartDatePicker(false);
            }}
            value={tempPickerDate}
          />
        )}

        <TouchableOpacity
          style={[styles.inputGroup, { flex: 1 }]}
          onPress={() => {
            setTempPickerDate(
              formData.endDate ? new Date(formData.endDate) : new Date()
            );
            setShowEndDatePicker(true);
          }}
        >
          <Ionicons name="calendar" size={24} style={styles.icons} />
          <Text style={styles.text}>
            {formData.endDate
              ? formatDateForText(formData.endDate)
              : "End Date"}
          </Text>
        </TouchableOpacity>
        {showEndDatePicker && (
          <RNDateTimePicker
            minimumDate={
              formData?.startDate ? new Date(formData.startDate) : new Date()
            }
            onChange={(event, date) => {
              if (date) {
                onHandleInputChange("endDate", formatDate(date));
              }
              setShowEndDatePicker(false);
            }}
            value={tempPickerDate}
          />
        )}
      </View>

      {/* Reminder Time */}
      <View style={styles.dateInputGroup}>
        <TouchableOpacity
          style={[styles.inputGroup, { flex: 1 }]}
          onPress={() => {
            setTempPickerDate(
              formData.reminder
                ? moment(formData.reminder, "h:mm A").toDate()
                : new Date()
            );
            setShowTimePicker(true);
          }}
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
          value={tempPickerDate}
        />
      )}

      {/* Submit Button */}
      <TouchableOpacity
        style={[styles.buttonStyle, { marginTop: 15 }]}
        onPress={SaveMedication}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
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
