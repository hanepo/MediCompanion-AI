import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  Button,
  Dimensions,
  Alert,
  TextInput, // Import TextInput for updating medication details
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  doc,
  setDoc,
  writeBatch,
  collection,
  addDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import moment from "moment";
import globalStyles from "../StyleFolder/stylesheet";
import Colors from "../constants/Colors";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import tablet from "../assets/tablet.png";
import capsule from "../assets/capsule.png";
import drop from "../assets/drop.png";
import syrup_ml from "../assets/syrup(ml).png";
import syrup_spoon from "../assets/syrup(spoon).png";
import injection from "../assets/injection.png";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import EmptyState from "../components/EmptyState";
import EmptyStateAppointment from "../components/EmptyStateAppointment";

const appointmentBg = require("../assets/appointment-image.png");

const medicationIcons = {
  Tablet: tablet,
  Capsules: capsule,
  Drops: drop,
  "Syrup (ml)": syrup_ml,
  "Syrup (spoon)": syrup_spoon,
  Injection: injection,
  Other: tablet,
};

const { width } = Dimensions.get("screen");

const medicineList = [
  { id: 1, name: "Paracetamol", type: "Tablet" },
  { id: 2, name: "Aspirin", type: "Tablet" },
  { id: 3, name: "Metformin", type: "Tablet" },
  { id: 4, name: "Ibuprofen", type: "Capsules" },
  { id: 5, name: "Amoxicillin", type: "Syrup (ml)" },
  { id: 6, name: "Geet", type: "Drops" },
];

const headerImage = require("../assets/profile.png");

const ReminderScreen = ({ navigation }) => {
  const [medications, setMedications] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [waterIntake, setWaterIntake] = useState(0);
  const [isAddMedicationModalVisible, setIsAddMedicationModalVisible] =
    useState(false); // Renamed for clarity
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [medicineToDelete, setMedicineToDelete] = useState(null);
  const [selectedDate, setSelectedDate] = useState(moment().toDate());
  const scrollViewRef = useRef(null);

  // New states for the Edit Medication Modal
  const [isEditMedicationModalVisible, setIsEditMedicationModalVisible] =
    useState(false);
  const [medicineToEdit, setMedicineToEdit] = useState(null);
  const [editMedicineName, setEditMedicineName] = useState("");
  const [editMedicineType, setEditMedicineType] = useState("");
  const [editMedicineTime, setEditMedicineTime] = useState(new Date());
  const [editMedicineDose, setEditMedicineDose] = useState("");

  // New states for the Edit Appointment Modal
  const [isEditAppointmentModalVisible, setIsEditAppointmentModalVisible] =
    useState(false);
  const [appointmentToEdit, setAppointmentToEdit] = useState(null);
  const [editAppointmentTitle, setEditAppointmentTitle] = useState("");
  const [editAppointmentDoctorName, setEditAppointmentDoctorName] =
    useState("");
  const [editAppointmentLocation, setEditAppointmentLocation] = useState("");
  const [editAppointmentTime, setEditAppointmentTime] = useState(new Date());
  const [showEditAppointmentTimePicker, setShowEditAppointmentTimePicker] =
    useState(false);

  const dates = Array.from({ length: 30 }).map((_, index) => {
    const date = moment().add(index - 7, "days");
    return {
      date: date.toDate(),
      weekday: date.format("ddd"),
      day: date.format("D"),
    };
  });

  useEffect(() => {
    if (scrollViewRef.current) {
      const initialScrollIndex = 7;
      scrollViewRef.current.scrollTo({
        x: (width / 3) * initialScrollIndex,
        animated: false,
      });
    }
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const user = auth.currentUser;
        if (!user) {
          console.log("No user logged in.");
          return;
        }

        const uid = user.uid;
        const formattedDate = moment(selectedDate).format("YYYY-MM-DD");

        // Medications
        const medRef = collection(db, "users", uid, "medications");
        const medQuery = query(medRef, where("date", "==", formattedDate));
        const medSnap = await getDocs(medQuery);
        const meds = medSnap.docs.map((doc) => ({
          firestoreId: doc.id,
          ...doc.data(),
        }));
        setMedications(meds);

        // Appointments
        const appRef = collection(db, "users", uid, "appointments");
        const appQuery = query(appRef, where("date", "==", formattedDate));
        const appSnap = await getDocs(appQuery);
        const apps = appSnap.docs.map((doc) => ({
          firestoreId: doc.id,
          ...doc.data(),
        }));
        setAppointments(apps);

        // Water Intake
        const waterDocRef = doc(db, "users", uid, "waterIntake", formattedDate);
        const waterSnap = await getDoc(waterDocRef);
        setWaterIntake(waterSnap.exists() ? waterSnap.data().amount : 0);
      } catch (error) {
        Alert.alert("Error", "Failed to fetch data: " + error.message);
      }
    };

    fetchData();
  }, [selectedDate]);

  const handleDateSelect = (date) => {
    setSelectedDate(date);
  };

  const handleTimeChange = (event, selected) => {
    setShowTimePicker(false);
    if (selected) setSelectedTime(selected);
  };

  const handleEditTimeChange = (event, selected) => {
    setShowTimePicker(false); // Use the same showTimePicker for simplicity or a new one
    if (selected) setEditMedicineTime(selected);
  };

  // New function for handling edit appointment time change
  const handleEditAppointmentTimeChange = (event, selected) => {
    setShowEditAppointmentTimePicker(false);
    if (selected) setEditAppointmentTime(selected);
  };

  const handleAddMedication = async () => {
    if (!selectedMedicine) {
      Alert.alert("Error", "Please select a medicine.");
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "No user logged in.");
      return;
    }

    try {
      const batch = writeBatch(db);
      const medRef = collection(db, "users", user.uid, "medications");

      for (let i = 0; i < 30; i++) {
        const date = moment(selectedDate).add(i, "days").format("YYYY-MM-DD");
        const docRef = doc(medRef);
        batch.set(docRef, {
          name: selectedMedicine.name,
          type: selectedMedicine.type || "Tablet",
          time: moment(selectedTime).format("h:mm A"),
          date,
          taken: false,
          dose: "N/A",
        });
      }

      const thirtyDaysAgo = moment(selectedDate)
        .subtract(30, "days")
        .format("YYYY-MM-DD");
      const oldQuery = query(medRef, where("date", "<", thirtyDaysAgo));
      const oldSnap = await getDocs(oldQuery);
      oldSnap.forEach((doc) => batch.delete(doc.ref));

      await batch.commit();
      Alert.alert("Success", "Medication added for the next 30 days!");
      setIsAddMedicationModalVisible(false); // Use the correct state
      setSelectedMedicine(null);
      // Re-fetch data will be triggered by selectedDate useEffect
    } catch (error) {
      Alert.alert("Error", "Failed to add medication: " + error.message);
    }
  };

  const toggleMedicationStatus = async (id) => {
    const med = medications.find((m) => m.firestoreId === id);
    if (!med) {
      Alert.alert("Error", "Medication not found.");
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "No user logged in.");
        return;
      }

      const updatedStatus = !med.taken;
      const takenTime = updatedStatus ? moment().format("HH:mm") : null;

      const medRef = doc(db, "users", user.uid, "medications", id);

      await updateDoc(medRef, {
        taken: updatedStatus,
        takenTime,
      });

      setMedications((prev) =>
        prev.map((m) =>
          m.firestoreId === id ? { ...m, taken: updatedStatus, takenTime } : m
        )
      );
    } catch (error) {
      Alert.alert("Error", "Failed to update medication: " + error.message);
    }
  };

  // --- NEW handleDeleteAllMedications function ---
  const handleDeleteAllMedications = async (medName, medType) => {
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "No user logged in.");
        return;
      }

      const medicationsRef = collection(db, "users", user.uid, "medications");
      const q = query(
        medicationsRef,
        where("name", "==", medName),
        where("type", "==", medType)
      );
      const querySnapshot = await getDocs(q);

      const batch = writeBatch(db);
      querySnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      Alert.alert("Success", "All related medications deleted.");
      setIsEditMedicationModalVisible(false); // Close edit modal
      // Trigger a re-fetch of data for the current selected date
      setSelectedDate(new Date(selectedDate.getTime())); // A hack to re-trigger useEffect with selectedDate
    } catch (error) {
      Alert.alert(
        "Error",
        "Failed to delete all medications: " + error.message
      );
    }
  };

  // --- MODIFIED handleDeleteMedication (now handles single deletion) ---
  const handleDeleteMedication = async (id) => {
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "No user logged in.");
        return;
      }

      await deleteDoc(doc(db, "users", user.uid, "medications", id));
      setMedications((prev) => prev.filter((m) => m.firestoreId !== id));
      setIsDeleteModalVisible(false);
      setIsEditMedicationModalVisible(false); // Close edit modal as well
      Alert.alert("Success", "Medication deleted.");
    } catch (error) {
      Alert.alert("Error", "Failed to delete medication: " + error.message);
    }
  };

  const handleUpdateMedication = async () => {
    if (!medicineToEdit) {
      Alert.alert("Error", "No medication selected for update.");
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "No user logged in.");
      return;
    }

    try {
      const medRef = doc(
        db,
        "users",
        user.uid,
        "medications",
        medicineToEdit.firestoreId
      );
      await updateDoc(medRef, {
        name: editMedicineName,
        type: editMedicineType,
        time: moment(editMedicineTime).format("h:mm A"),
        dose: editMedicineDose,
      });

      Alert.alert("Success", "Medication updated successfully!");
      setIsEditMedicationModalVisible(false);
      // Re-fetch data for the current selected date to update the UI
      // This will be triggered by the selectedDate useEffect, so no need to explicitly call fetchData
    } catch (error) {
      Alert.alert("Error", "Failed to update medication: " + error.message);
    }
  };

  // Function to open the edit medication modal
  const openEditMedicationModal = (med) => {
    setMedicineToEdit(med);
    setEditMedicineName(med.name);
    setEditMedicineType(med.type || "Tablet");
    setEditMedicineTime(moment(med.time, "h:mm A").toDate()); // Convert time string to Date object
    setEditMedicineDose(med.dose || "");
    setIsEditMedicationModalVisible(true);
  };

  // --- NEW: Handle Appointment Edit/Delete ---
  const openEditAppointmentModal = (appointment) => {
    setAppointmentToEdit(appointment);
    setEditAppointmentTitle(appointment.title);
    setEditAppointmentDoctorName(appointment.doctorName);
    setEditAppointmentLocation(appointment.location);
    setEditAppointmentTime(moment(appointment.time, "h:mm A").toDate()); // Convert time string to Date object
    setIsEditAppointmentModalVisible(true);
  };

  const handleUpdateAppointment = async () => {
    if (!appointmentToEdit) {
      Alert.alert("Error", "No appointment selected for update.");
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "No user logged in.");
      return;
    }

    try {
      const appRef = doc(
        db,
        "users",
        user.uid,
        "appointments",
        appointmentToEdit.firestoreId
      );
      await updateDoc(appRef, {
        title: editAppointmentTitle,
        doctorName: editAppointmentDoctorName,
        location: editAppointmentLocation,
        time: moment(editAppointmentTime).format("h:mm A"),
      });

      Alert.alert("Success", "Appointment updated successfully!");
      setIsEditAppointmentModalVisible(false);
      // Re-fetch data for the current selected date to update the UI
      setSelectedDate(new Date(selectedDate.getTime())); // Trigger useEffect
    } catch (error) {
      Alert.alert("Error", "Failed to update appointment: " + error.message);
    }
  };

  const handleDeleteAppointment = async (id) => {
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "No user logged in.");
        return;
      }

      await deleteDoc(doc(db, "users", user.uid, "appointments", id));
      setAppointments((prev) => prev.filter((app) => app.firestoreId !== id));
      setIsEditAppointmentModalVisible(false); // Close modal after deletion
      Alert.alert("Success", "Appointment deleted.");
    } catch (error) {
      Alert.alert("Error", "Failed to delete appointment: " + error.message);
    }
  };

  const confirmDeleteAppointment = (id) => {
    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this appointment?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          onPress: () => handleDeleteAppointment(id),
          style: "destructive",
        },
      ],
      { cancelable: true }
    );
  };

  const handleAddWater = async () => {
    if (waterIntake >= 8) {
      Alert.alert("Info", "You've reached your daily water intake goal!");
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "No user logged in.");
        return;
      }

      const newAmount = waterIntake + 1;
      await setDoc(
        doc(
          db,
          "users",
          user.uid,
          "waterIntake",
          moment(selectedDate).format("YYYY-MM-DD")
        ),
        { amount: newAmount, date: moment(selectedDate).format("YYYY-MM-DD") }
      );
      setWaterIntake(newAmount);
    } catch (error) {
      Alert.alert("Error", "Failed to update water intake: " + error.message);
    }
  };

  return (
    <View style={{ backgroundColor: "white", flex: 1 }}>
      {/* App Bar */}
      <View style={globalStyles.appBar}>
        <Text style={globalStyles.appBarTitle}>Reminder</Text>
        <TouchableOpacity onPress={() => navigation.navigate("UserProfile")}>
          <Image source={headerImage} style={globalStyles.profileIcon} />
        </TouchableOpacity>
      </View>

      {/* Scrollable Calendar */}
      <ScrollView
        horizontal
        ref={scrollViewRef}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.datePickerContainer}
      >
        {dates.map((item, index) => {
          const isSelected = moment(selectedDate).isSame(item.date, "day");
          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.dateItem,
                isSelected && { backgroundColor: Colors.PRIMARY },
              ]}
              onPress={() => handleDateSelect(item.date)}
            >
              <Text
                style={[styles.dateWeekday, isSelected && { color: "#fff" }]}
              >
                {item.weekday}
              </Text>
              <View
                style={[
                  styles.dateContainer,
                  isSelected && { backgroundColor: "#00a85a" },
                ]}
              >
                <Text style={[styles.dateDay, isSelected && { color: "#FFF" }]}>
                  {item.day}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.mainContentContainer}>
        {/* Medication Section */}
        <View style={styles.sectionContainer}>
          <View style={styles.headerView}>
            <Text style={styles.header}>Medications</Text>
            <TouchableOpacity
              onPress={() => setIsAddMedicationModalVisible(true)} // Use the state for the add modal
            >
              <MaterialIcons
                name="add-circle"
                size={30}
                color={Colors.PRIMARY}
              />
            </TouchableOpacity>
          </View>

          {medications.length > 0 ? (
            medications.map((med) => (
              <TouchableOpacity // Make the whole banner tappable
                key={med.firestoreId}
                style={styles.medicationBanner}
                onPress={() => openEditMedicationModal(med)} // Open edit modal on press
              >
                <View style={styles.imageContainer}>
                  <Image
                    source={
                      medicationIcons[med.type?.name || med.type || "Tablet"]
                    }
                    style={styles.medicationIcon}
                  />
                </View>
                <View style={styles.medicationDetails}>
                  <Text style={styles.medicationDose}>{med.dose || "N/A"}</Text>
                  <Text style={styles.medicationName}>{med.name}</Text>
                  <View style={styles.medicationTime}>
                    <MaterialIcons
                      name="access-time-filled"
                      size={20}
                      color="black"
                    />
                    <Text>{med.time}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => toggleMedicationStatus(med.firestoreId)}
                  style={[
                    moment().isBefore(selectedDate, "day") && { opacity: 0.5 },
                  ]}
                  disabled={moment().isBefore(selectedDate, "day")}
                >
                  <FontAwesome6
                    name={med.taken ? "check-circle" : "circle"}
                    size={24}
                    color={med.taken ? "#00c851" : "#bbb"}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          ) : (
            <EmptyState
              title="No medications"
              subtitle="You don't have medications for this day."
            />
          )}
        </View>
        {/* End Medication Section */}

        {/* Appointments Section */}
        <View style={styles.sectionContainer}>
          <View style={styles.headerView}>
            <Text style={styles.header}>Appointments</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate("AddAppointment")}
            >
              <MaterialIcons
                name="add-circle"
                size={30}
                color={Colors.PRIMARY}
              />
            </TouchableOpacity>
          </View>

          {appointments.length > 0 ? (
            appointments.map((appointment) => (
              <TouchableOpacity // Make the whole banner tappable
                key={appointment.firestoreId}
                style={styles.appointmentBanner}
                onPress={() => openEditAppointmentModal(appointment)} // Open edit appointment modal
              >
                <View style={styles.appointmentDetails}>
                  <Text style={styles.appointmentDoctor}>
                    {appointment.doctorName}, {appointment.location}
                  </Text>
                  <Text style={styles.appointmentText}>
                    {appointment.title}
                  </Text>
                  <View style={styles.appointmentTime}>
                    <MaterialIcons
                      name="access-time-filled"
                      size={20}
                      color="black"
                    />
                    <Text style={styles.appointmentDoctor}>
                      {moment(appointment.date).format("Do MMMM YYYY")},{" "}
                      {moment(appointment.time, "h:mm A").format("h:mm A")}
                    </Text>
                  </View>
                </View>
                <Image source={appointmentBg} style={styles.appointmentImage} />
                <TouchableOpacity
                  onPress={() =>
                    confirmDeleteAppointment(appointment.firestoreId)
                  } // Confirm deletion
                  style={styles.deleteButton}
                >
                  <MaterialIcons name="delete" size={24} color="#FF5252" />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          ) : (
            <EmptyStateAppointment
              title="No appointments"
              subtitle="You don't have appointments for this day."
            />
          )}
        </View>
        {/* End Appointments Section */}

        {/* Water Tracker Section */}
        <View style={styles.sectionContainer}>
          <Text style={styles.header}>Daily Water Intake</Text>
          <Text style={styles.waterProgress}>
            {waterIntake}/8 Glasses Drunk Today
          </Text>

          <View style={styles.waterTracker}>
            {[...Array(8)].map((_, index) => (
              <View
                key={index}
                style={[
                  styles.waterGlass,
                  {
                    backgroundColor:
                      index < waterIntake ? Colors.PRIMARY : "#E0E0E0",
                  },
                ]}
              />
            ))}
          </View>

          <TouchableOpacity
            style={[
              styles.addGoalButton,
              moment().isBefore(selectedDate, "day") && { opacity: 0.5 },
            ]}
            onPress={handleAddWater}
            disabled={moment().isBefore(selectedDate, "day")}
          >
            <FontAwesome6 name="add" size={24} color="white" />
            <Text style={styles.addGoalText}> Add 1 Glass</Text>
          </TouchableOpacity>
        </View>

        {/* End Water Tracker Section */}
      </ScrollView>

      {/* Modal for Adding Medication */}
      <Modal
        visible={isAddMedicationModalVisible} // Use the renamed state
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsAddMedicationModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Medication</Text>

            {/* Medicine Selection */}
            <View style={styles.medicineList}>
              {medicineList.map((med) => (
                <TouchableOpacity
                  key={med.id}
                  style={[
                    styles.medicineItem,
                    selectedMedicine?.id === med.id &&
                      styles.selectedMedicineItem,
                  ]}
                  onPress={() => setSelectedMedicine(med)}
                >
                  <Text
                    style={[
                      styles.medicineItemText,
                      selectedMedicine?.id === med.id && { color: "#FFF" },
                    ]}
                  >
                    {med.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Time Picker */}
            <TouchableOpacity
              style={styles.timePickerButton}
              onPress={() => setShowTimePicker(true)}
            >
              <Text style={styles.timePickerText}>
                {moment(selectedTime).format("h:mm A")}
              </Text>
            </TouchableOpacity>

            {showTimePicker && (
              <DateTimePicker
                value={selectedTime}
                mode="time"
                is24Hour={false}
                display="default"
                onChange={handleTimeChange}
              />
            )}

            <Button title="Add" onPress={handleAddMedication} />
            <Button
              title="Cancel"
              onPress={() => setIsAddMedicationModalVisible(false)}
              color="#FF5252"
            />
          </View>
        </View>
      </Modal>

      {/* Modal for Editing Medication */}
      <Modal
        visible={isEditMedicationModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditMedicationModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Medication</Text>

            <Text style={styles.modalLabel}>Medication Name:</Text>
            <TextInput
              style={styles.textInput}
              value={editMedicineName}
              onChangeText={setEditMedicineName}
            />

            <Text style={styles.modalLabel}>Medication Type:</Text>
            {/* You might want a Picker or a similar selection component for type */}
            <TextInput
              style={styles.textInput}
              value={editMedicineType}
              onChangeText={setEditMedicineType}
              placeholder="e.g., Tablet, Capsules, Syrup (ml)"
            />

            <Text style={styles.modalLabel}>Dose:</Text>
            <TextInput
              style={styles.textInput}
              value={editMedicineDose}
              onChangeText={setEditMedicineDose}
              placeholder="e.g., 1 tablet, 5ml"
            />

            <Text style={styles.modalLabel}>Time:</Text>
            <TouchableOpacity
              style={styles.timePickerButton}
              onPress={() => setShowTimePicker(true)} // Reuse or create new showTimePicker for edit
            >
              <Text style={styles.timePickerText}>
                {moment(editMedicineTime).format("h:mm A")}
              </Text>
            </TouchableOpacity>

            {showTimePicker && (
              <DateTimePicker
                value={editMedicineTime}
                mode="time"
                is24Hour={false}
                display="default"
                onChange={handleEditTimeChange}
              />
            )}

            <View style={styles.modalActions}>
              <Button title="Update" onPress={handleUpdateMedication} />
              <Button
                title="Delete This One"
                onPress={() => {
                  Alert.alert(
                    "Confirm Delete",
                    "Are you sure you want to delete this specific medication entry?",
                    [
                      {
                        text: "Cancel",
                        style: "cancel",
                      },
                      {
                        text: "Delete",
                        onPress: () =>
                          handleDeleteMedication(medicineToEdit.firestoreId),
                        style: "destructive",
                      },
                    ],
                    { cancelable: true }
                  );
                }}
                color="#FF5252"
              />
              <Button
                title="Delete All"
                onPress={() => {
                  Alert.alert(
                    "Confirm Delete All",
                    "Are you sure you want to delete ALL entries for this medication (across all dates)?",
                    [
                      {
                        text: "Cancel",
                        style: "cancel",
                      },
                      {
                        text: "Delete All",
                        onPress: () =>
                          handleDeleteAllMedications(
                            medicineToEdit.name,
                            medicineToEdit.type
                          ),
                        style: "destructive",
                      },
                    ],
                    { cancelable: true }
                  );
                }}
                color="#FF5252"
              />
              <Button
                title="Cancel"
                onPress={() => setIsEditMedicationModalVisible(false)}
                color="#888"
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal for Editing Appointment */}
      <Modal
        visible={isEditAppointmentModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditAppointmentModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Appointment</Text>

            <Text style={styles.modalLabel}>Title:</Text>
            <TextInput
              style={styles.textInput}
              value={editAppointmentTitle}
              onChangeText={setEditAppointmentTitle}
            />

            <Text style={styles.modalLabel}>Doctor Name:</Text>
            <TextInput
              style={styles.textInput}
              value={editAppointmentDoctorName}
              onChangeText={setEditAppointmentDoctorName}
            />

            <Text style={styles.modalLabel}>Location:</Text>
            <TextInput
              style={styles.textInput}
              value={editAppointmentLocation}
              onChangeText={setEditAppointmentLocation}
            />

            <Text style={styles.modalLabel}>Time:</Text>
            <TouchableOpacity
              style={styles.timePickerButton}
              onPress={() => setShowEditAppointmentTimePicker(true)}
            >
              <Text style={styles.timePickerText}>
                {moment(editAppointmentTime).format("h:mm A")}
              </Text>
            </TouchableOpacity>

            {showEditAppointmentTimePicker && (
              <DateTimePicker
                value={editAppointmentTime}
                mode="time"
                is24Hour={false}
                display="default"
                onChange={handleEditAppointmentTimeChange}
              />
            )}

            <View style={styles.modalActions}>
              <Button title="Update" onPress={handleUpdateAppointment} />
              <Button
                title="Delete"
                onPress={() =>
                  confirmDeleteAppointment(appointmentToEdit.firestoreId)
                }
                color="#FF5252"
              />
              <Button
                title="Cancel"
                onPress={() => setIsEditAppointmentModalVisible(false)}
                color="#888"
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal (kept for consistency with original, but now redundant for meds) */}
      <Modal
        visible={isDeleteModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsDeleteModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Medication</Text>
            <Text>Are you sure you want to delete this medication?</Text>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-around",
                marginTop: 20,
              }}
            >
              <Button
                title="Yes"
                onPress={() => {
                  handleDeleteMedication(medicineToDelete);
                }}
              />
              <Button
                title="No"
                onPress={() => setIsDeleteModalVisible(false)}
                color="#FF5252"
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ReminderScreen;

const styles = StyleSheet.create({
  // Container Styles
  mainContentContainer: {
    paddingHorizontal: 22,
    paddingVertical: 30,
    flexGrow: 1,
    justifyContent: "flex-start",
    flexDirection: "column",
  },
  sectionContainer: {
    marginBottom: 30, // Add some space between sections
  },

  // Date Picker Styles
  datePickerContainer: {
    paddingTop: 10,
    paddingHorizontal: 10,
    paddingBottom: 30,
  },
  dateItem: {
    alignItems: "center",
    borderRadius: 22,
    marginHorizontal: 5,
    justifyContent: "space-between",
    backgroundColor: "#9ad6ba",
    width: 52.8,
    height: 82,
    gap: 2,
    flexDirection: "column",
  },
  dateWeekday: {
    fontSize: 14,
    color: "black",
    fontWeight: "bold",
    marginBottom: 0,
    marginTop: 8,
  },
  dateContainer: {
    backgroundColor: "#bbefd7",
    width: "100%",
    height: 58,
    borderRadius: 22,
    paddingHorizontal: "auto",
    paddingVertical: "auto",
    alignItems: "center",
    justifyContent: "center",
  },
  dateDay: {
    fontSize: 27,
    fontWeight: "900",
    color: "#000",
  },

  // Header Styles
  headerView: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  header: {
    fontSize: 21,
    fontWeight: "bold",
    color: Colors.PRIMARY,
    marginBottom: 10,
  },

  // Medication Styles
  medicationBanner: {
    height: 122.2,
    backgroundColor: "#eef0f4",
    padding: 20,
    borderRadius: 35,
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginBottom: 10,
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
  statusButton: {
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
    marginRight: 10,
  },
  statusText: {
    color: "#FFF",
    fontWeight: "bold",
  },
  noMedicationText: {
    textAlign: "center",
    color: "#888",
    fontSize: 16,
    marginTop: 10,
  },

  // Water Tracker Styles
  waterProgress: {
    fontSize: 16,
    color: "#555",
    textAlign: "center",
    marginBottom: 10,
  },
  waterTracker: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingHorizontal: 10, // Add some padding for the glasses
  },
  waterGlass: {
    width: 35, // Adjusted width for better spacing
    height: 35, // Adjusted height
    borderRadius: 10,
  },

  // Button Styles
  addMedicationButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    width: "70%",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 20,
  },
  addMedicationButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  addGoalButton: {
    padding: 15,
    backgroundColor: Colors.PRIMARY,
    borderRadius: 15,
    width: "100%",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5, // Added some gap
  },
  addGoalText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  deleteButton: {
    padding: 10,
    marginLeft: 10, // Added some space
  },
  deleteButtonText: {
    color: "#FF5252",
    fontSize: 20,
    zIndex: 100,
  },

  // Appointment Banner
  appointmentBanner: {
    height: 122.2,
    backgroundColor: "#eef0f4",
    padding: 20,
    borderRadius: 35,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 18,
    marginBottom: 10,
    overflow: "hidden", // Hide image overflow
  },
  appointmentDoctor: {
    fontSize: 15,
    color: "black",
  },
  appointmentDetails: {
    flex: 1,
  },
  appointmentText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "black",
  },
  appointmentTime: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  appointmentImage: {
    position: "absolute",
    width: 91.7,
    height: 106,
    right: 20,
    bottom: 0,
    zIndex: 0,
    resizeMode: "contain",
  },
  noAppointmentText: {
    textAlign: "center",
    color: "#888",
    fontSize: 16,
    marginTop: 10,
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    width: "80%",
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
    textAlign: "center",
  },
  modalLabel: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
    marginTop: 10,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#E0EAE4",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    fontSize: 16,
  },
  medicineList: {
    marginBottom: 20,
  },
  medicineItem: {
    padding: 15,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    borderRadius: 10,
    marginBottom: 10,
    alignItems: "center", // Center text
  },
  selectedMedicineItem: {
    backgroundColor: Colors.PRIMARY, // Use your primary color for selection
    borderColor: Colors.PRIMARY,
  },
  medicineItemText: {
    fontSize: 16,
    color: "#555",
  },
  timePickerButton: {
    borderWidth: 1,
    borderColor: "#E0EAE4",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    alignItems: "center",
  },
  timePickerText: {
    fontSize: 16,
    color: "#555",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 20,
  },
});
