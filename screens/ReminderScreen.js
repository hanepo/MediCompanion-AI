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
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import moment from "moment";
import globalStyles from "../StyleFolder/stylesheet";
import Colors from "../constants/Colors";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import tablet from "../assets/tablet.png";
import capsule from "../assets/capsule.png";
import drop from "../assets/drop.png";
import syrup_ml from "../assets/syrup(ml).png"; // Renamed to avoid special characters
import syrup_spoon from "../assets/syrup(spoon).png"; // Renamed
import injection from "../assets/injection.png";
// If "Other" uses tablet.png, you already have it. If it's a unique image, import it too.

// Create a mapping object to easily retrieve the image source
const medicationIcons = {
  Tablet: tablet,
  Capsules: capsule,
  Drops: drop,
  "Syrup (ml)": syrup_ml,
  "Syrup (spoon)": syrup_spoon,
  Injection: injection,
  Other: tablet, // Assuming 'Other' also uses the tablet icon as per your TypeList
};

const { width } = Dimensions.get("screen");

// Predefined list of medicines
const medicineList = [
  { id: 1, name: "Paracetamol" },
  { id: 2, name: "Aspirin" },
  { id: 3, name: "Metformin" },
  { id: 4, name: "Ibuprofen" },
  { id: 5, name: "Amoxicillin" },
  { id: 6, name: "Geet" },
];

const headerImage = require("../assets/profile.png");
const medicineIcon = require("../assets/medicine.png");
const appointmentIcon = require("../assets/calendar.png");

const ReminderScreen = ({ navigation }) => {
  const [medications, setMedications] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [waterIntake, setWaterIntake] = useState(0);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [medicineToDelete, setMedicineToDelete] = useState(null);
  const [selectedDate, setSelectedDate] = useState(moment().toDate()); // Selected date state
  const scrollViewRef = useRef(null);

  // Generate dates for the horizontal scroll (7 days before and after today)
  const dates = Array.from({ length: 30 }).map((_, index) => {
    const date = moment().add(index - 7, "days"); // Today is in the middle (index 7)
    return {
      date: date.toDate(),
      weekday: date.format("ddd"),
      day: date.format("D"),
    };
  });

  // Scroll to today's date when the component mounts
  useEffect(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ x: (width / 3) * 7, animated: false }); // Scroll to today's date
    }
  }, []);

  // Fetch medications and appointments for the selected date
  useEffect(() => {
    const fetchData = async () => {
      try {
        const user = auth.currentUser;
        if (user) {
          // Fetch medications
          const medicationsRef = collection(
            db,
            "users",
            user.uid,
            "medications"
          );
          const medicationsQuery = query(
            medicationsRef,
            where("date", "==", moment(selectedDate).format("YYYY-MM-DD"))
          );
          const medicationsSnapshot = await getDocs(medicationsQuery);
          const medicationsData = medicationsSnapshot.docs.map((doc) => ({
            firestoreId: doc.id,
            ...doc.data(),
          }));
          setMedications(medicationsData);

          // Fetch appointments
          const appointmentsRef = collection(
            db,
            "users",
            user.uid,
            "appointments"
          );
          const appointmentsQuery = query(
            appointmentsRef,
            where("date", "==", moment(selectedDate).format("YYYY-MM-DD"))
          );
          const appointmentsSnapshot = await getDocs(appointmentsQuery);
          const appointmentsData = appointmentsSnapshot.docs.map((doc) => ({
            firestoreId: doc.id,
            ...doc.data(),
          }));
          setAppointments(appointmentsData);

          // Fetch water intake
          const waterIntakeRef = doc(
            db,
            "users",
            user.uid,
            "waterIntake",
            moment(selectedDate).format("YYYY-MM-DD")
          );
          const waterIntakeDoc = await getDoc(waterIntakeRef);

          if (waterIntakeDoc.exists()) {
            setWaterIntake(waterIntakeDoc.data().amount);
          } else {
            setWaterIntake(0);
          }
        }
      } catch (error) {
        alert("Failed to fetch data: " + error.message);
      }
    };

    fetchData();
  }, [selectedDate]);

  // Handle date selection
  const handleDateSelect = (date) => {
    setSelectedDate(date);
  };

  const handleTimeChange = (event, selected) => {
    setShowTimePicker(false); // Hide the time picker
    if (selected) {
      setSelectedTime(selected); // Update the selected time
    }
  };

  // Add medication to the list and Firestore
  const handleAddMedication = async () => {
    if (!selectedMedicine) {
      alert("Please select a medicine.");
      return;
    }

    const user = auth.currentUser;
    if (!user) return;

    try {
      const batch = writeBatch(db);
      const medicationRef = collection(db, "users", user.uid, "medications");

      // Generate medications for the next 30 days
      for (let i = 0; i < 30; i++) {
        const futureDate = moment(selectedDate)
          .add(i, "days")
          .format("YYYY-MM-DD");

        const newMedication = {
          name: selectedMedicine.name,
          time: moment(selectedTime).format("h:mm A"),
          date: futureDate,
          taken: false,
        };

        const docRef = doc(medicationRef); // Create a new doc for each day
        batch.set(docRef, newMedication);
      }

      // Delete medications older than 30 days
      const thirtyDaysAgo = moment(selectedDate)
        .subtract(30, "days")
        .format("YYYY-MM-DD");

      const oldMedicationsQuery = query(
        medicationRef,
        where("date", "<", thirtyDaysAgo)
      );

      const oldMedicationsSnapshot = await getDocs(oldMedicationsQuery);
      oldMedicationsSnapshot.forEach((doc) => {
        batch.delete(doc.ref); // Add to batch for deletion
      });

      await batch.commit(); // Save new medications and delete old ones

      alert("Medication added for the next 30 days!");
      setIsModalVisible(false);
      setSelectedMedicine(null);
    } catch (error) {
      alert("Failed to add medication: " + error.message);
    }
  };

  // Toggle medication status (Taken/Missed)
  const toggleMedicationStatus = async (firestoreId) => {
    const medicationToUpdate = medications.find(
      (med) => med.firestoreId === firestoreId
    );

    if (!medicationToUpdate) {
      alert("Medication not found.");
      return;
    }

    const updatedStatus = !medicationToUpdate.taken;
    const takenTime = updatedStatus ? moment().format("HH:mm") : null; // Save time if taken

    try {
      const user = auth.currentUser;
      if (user) {
        await setDoc(
          doc(db, "users", user.uid, "medications", firestoreId),
          { taken: updatedStatus, takenTime: takenTime }, // Store time
          { merge: true }
        );
      }

      const updatedMedications = medications.map((med) =>
        med.firestoreId === firestoreId
          ? { ...med, taken: updatedStatus, takenTime: takenTime }
          : med
      );
      setMedications(updatedMedications);
    } catch (error) {
      alert("Failed to update medication status: " + error.message);
    }
  };

  // Delete medication with confirmation
  const handleDeleteMedication = async (firestoreId) => {
    try {
      const user = auth.currentUser;
      if (user) {
        await deleteDoc(doc(db, "users", user.uid, "medications", firestoreId));
      }

      setMedications(
        medications.filter((med) => med.firestoreId !== firestoreId)
      );
      setIsDeleteModalVisible(false);
    } catch (error) {
      alert("Failed to delete medication: " + error.message);
    }
  };

  // Add water intake and save to Firestore
  const handleAddWater = async () => {
    if (waterIntake < 8) {
      const newWaterIntake = waterIntake + 1;

      try {
        const user = auth.currentUser;
        if (user) {
          await setDoc(
            doc(
              db,
              "users",
              user.uid,
              "waterIntake",
              moment(selectedDate).format("YYYY-MM-DD")
            ),
            {
              amount: newWaterIntake,
              date: moment(selectedDate).format("YYYY-MM-DD"),
            }
          );
        }

        setWaterIntake(newWaterIntake);
      } catch (error) {
        alert("Failed to update water intake: " + error.message);
      }
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "white" }}>
      {/* App Bar */}
      <View style={globalStyles.appBar}>
        <Text style={globalStyles.appBarTitle}>Reminder</Text>
        <Image source={headerImage} style={globalStyles.profileIcon} />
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
      <ScrollView contentContainerStyle={styles.container}>
        {/* Medication Section */}
        <View style={styles.headerView}>
          <Text style={styles.header}>Medication</Text>
          {/* Add Medication Button */}
          <TouchableOpacity
            /*onPress={() => setIsModalVisible(true)}*/
            onPress={() => navigation.navigate("AddMedication")}
          >
            <MaterialIcons name="add-circle" size={30} color={Colors.PRIMARY} />
          </TouchableOpacity>
        </View>

        {/* Medication List */}
        {medications.map((med) => (
          <View key={med.firestoreId} style={styles.medicationBanner}>
            <View style={styles.imageContainer}>
              <Image
                source={medicationIcons[med.type.name]} // Access via the medication type name
                style={styles.medicationIcon}
              />
            </View>
            <View style={styles.medicationDetails}>
              <Text style={styles.medicationDose}>{med.dose}</Text>
              <Text style={styles.medicationName}>{med.name}</Text>
              <View style={styles.medicationTime}>
                {/* You might need to import MaterialIcons if you want to use it */}
                <MaterialIcons
                  name="access-time-filled"
                  size={20}
                  color="black"
                />
                <Text>{med.time}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.statusButton,
                { backgroundColor: med.taken ? "#64C23D" : "#FF5252" },
              ]}
              onPress={() => toggleMedicationStatus(med.firestoreId)}
            >
              <Text style={styles.statusText}>{med.taken ? "✔" : "❌"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => {
                setMedicineToDelete(med.firestoreId);
                setIsDeleteModalVisible(true);
              }}
            >
              <Text style={styles.deleteButtonText}>❌</Text>
            </TouchableOpacity>
          </View>
        ))}

        {/* Water Tracker */}
        <Text style={styles.header}>💧 Daily Water Intake</Text>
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
                  backgroundColor: index < waterIntake ? "#64C23D" : "#E0E0E0",
                },
              ]}
            />
          ))}
        </View>

        {/* Add Water Button */}
        <TouchableOpacity style={styles.addGoalButton} onPress={handleAddWater}>
          <Text style={styles.addGoalText}>➕ Add 1 Glass</Text>
        </TouchableOpacity>

        {/* Appointments Section */}
        <Text style={styles.header}>📌 Appointments</Text>

        {/* Add Appointment Button */}
        <TouchableOpacity
          style={styles.addMedicationButton}
          onPress={() => navigation.navigate("AddAppointment")}
        >
          <Text style={styles.addMedicationButtonText}>➕ Add Appointment</Text>
        </TouchableOpacity>

        {/* Appointments List */}
        {appointments.map((appointment) => (
          <View key={appointment.firestoreId} style={styles.appointmentCard}>
            <Image source={appointmentIcon} style={styles.appointmentIcon} />
            <View style={styles.appointmentDetails}>
              <Text style={styles.appointmentText}>
                {appointment.title} - {appointment.location}
              </Text>
              <Text style={styles.appointmentTime}>
                {moment(appointment.time, "h:mm A").format("h:mm A")}
              </Text>
              <Text style={styles.appointmentNotes}>{appointment.notes}</Text>
            </View>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDeleteAppointment(appointment.firestoreId)}
            >
              <Text style={styles.deleteButtonText}>❌</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {/* Modal for Adding Medication */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsModalVisible(false)}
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
                  <Text style={styles.medicineItemText}>{med.name}</Text>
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
              onPress={() => setIsModalVisible(false)}
              color="#FF5252"
            />
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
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
            <Button
              title="Yes"
              onPress={() => {
                handleDeleteMedication(medicineToDelete);
                setIsDeleteModalVisible(false);
              }}
            />
            <Button
              title="No"
              onPress={() => setIsDeleteModalVisible(false)}
              color="#FF5252"
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ReminderScreen;

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  datePickerContainer: {
    paddingVertical: 10,
    paddingHorizontal: 10,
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
  medicationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 15,
    marginBottom: 15,
    shadowColor: "#A6D49F",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  medicationIcon: {
    width: 40,
    height: 40,
    marginRight: 10,
  },
  medicationDetails: {
    flex: 1,
  },
  medicationName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  medicationTime: {
    fontSize: 16,
    color: "#555",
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
  deleteButton: {
    padding: 10,
  },
  deleteButtonText: {
    color: "#FF5252",
    fontSize: 16,
  },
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
  },
  waterGlass: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  addGoalButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 30,
    alignItems: "center",
    marginTop: 20,
    shadowColor: "#64C23D",
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 5,
  },
  addGoalText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  appointmentCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  appointmentIcon: {
    width: 40,
    height: 40,
    marginRight: 16,
  },
  appointmentDetails: {
    flex: 1,
  },
  appointmentText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  appointmentTime: {
    fontSize: 14,
    color: "#888",
  },
  appointmentNotes: {
    fontSize: 14,
    color: "#888",
  },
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
  },
  selectedMedicineItem: {
    backgroundColor: "#64C23D",
    borderColor: "#64C23D",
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
  },
  timePickerText: {
    fontSize: 16,
    color: "#555",
  },
  // Medication Banner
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
  },
  medicationIcon: {
    width: 46.3,
    height: 53.4,
    marginHorizontal: "auto",
    marginVertical: "auto",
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
  noMedicationText: {
    textAlign: "center",
    color: "#888",
    fontSize: 16,
    marginTop: 10,
  },
});
