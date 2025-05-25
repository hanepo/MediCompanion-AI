import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  Dimensions,
  Alert,
} from "react-native";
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
  onSnapshot, // This was correctly added by you!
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
import { useIsFocused, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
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

const headerImage = require("../assets/profile.png");

const PatientSchedule = ({ navigation }) => {
  const route = useRoute();
  const { patientId, patientNickname } = route.params;

  const [medications, setMedications] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [waterIntake, setWaterIntake] = useState(0);
  const [selectedDate, setSelectedDate] = useState(moment().toDate());
  const scrollViewRef = useRef(null);
  const dateItemRefs = useRef({});
  const isFocused = useIsFocused();

  const [isViewMedicationModalVisible, setIsViewMedicationModalVisible] =
    useState(false);
  const [medicationToView, setMedicationToView] = useState(null);
  const [isViewAppointmentModalVisible, setIsViewAppointmentModalVisible] =
    useState(false);
  const [appointmentToView, setAppointmentToView] = useState(null);

  const generateDates = useCallback(() => {
    const startOfWeek = moment().subtract(7, "days");
    const endOfWeek = moment().add(7, "days");
    const days = [];
    let currentDay = moment(startOfWeek);

    while (currentDay.isSameOrBefore(endOfWeek)) {
      const isToday = currentDay.isSame(moment(), "day");
      days.push({
        date: currentDay.toDate(),
        weekday: isToday ? "Today" : currentDay.format("ddd"),
        day: currentDay.format("D"),
      });
      currentDay.add(1, "day");
    }
    return days;
  }, []);

  const [dates, setDates] = useState(generateDates());

  const fetchData = useCallback(() => {
    if (!patientId) {
      console.error("No patient ID provided for fetching data.");
      setMedications([]);
      setAppointments([]);
      setWaterIntake(0);
      return () => {};
    }

    const formattedDate = moment(selectedDate).format("YYYY-MM-DD");

    const medRef = collection(db, "users", patientId, "medications");
    const medQuery = query(medRef, where("date", "==", formattedDate));
    const unsubscribeMed = onSnapshot(
      medQuery,
      (querySnapshot) => {
        let meds = querySnapshot.docs.map((doc) => ({
          firestoreId: doc.id,
          ...doc.data(),
        }));
        meds.sort((a, b) =>
          moment(a.time, "h:mm A").diff(moment(b.time, "h:mm A"))
        );
        setMedications(meds);
      },
      (error) => {
        console.error("Error fetching medications for patient:", error);
        Alert.alert(
          "Error",
          "Failed to fetch patient medications: " + error.message
        );
      }
    );

    const appRef = collection(db, "users", patientId, "appointments");
    const appQuery = query(appRef, where("date", "==", formattedDate));
    const unsubscribeApp = onSnapshot(
      appQuery,
      (querySnapshot) => {
        let apps = querySnapshot.docs.map((doc) => ({
          firestoreId: doc.id,
          ...doc.data(),
        }));
        apps.sort((a, b) =>
          moment(a.time, "h:mm A").diff(moment(b.time, "h:mm A"))
        );
        setAppointments(apps);
      },
      (error) => {
        console.error("Error fetching appointments for patient:", error);
        Alert.alert(
          "Error",
          "Failed to fetch patient appointments: " + error.message
        );
      }
    );

    const waterDocRef = doc(
      db,
      "users",
      patientId,
      "waterIntake",
      formattedDate
    );
    const unsubscribeWater = onSnapshot(
      waterDocRef,
      (docSnap) => {
        setWaterIntake(docSnap.exists() ? docSnap.data().amount : 0);
      },
      (error) => {
        console.error("Error fetching water intake for patient:", error);
        Alert.alert(
          "Error",
          "Failed to fetch patient water intake: " + error.message
        );
      }
    );

    return () => {
      unsubscribeMed();
      unsubscribeApp();
      unsubscribeWater();
    };
  }, [selectedDate, patientId]);

  const scrollToToday = useCallback(() => {
    const todayIndex = dates.findIndex((item) =>
      moment(item.date).isSame(moment(), "day")
    );

    if (
      todayIndex !== -1 &&
      scrollViewRef.current &&
      dateItemRefs.current[todayIndex]
    ) {
      const { width: screenWidth } = Dimensions.get("window");

      // Removed setTimeout wrapper for measureLayout
      // Added optional chaining for measureLayout to prevent crash if ref is not fully available
      dateItemRefs.current[todayIndex]?.measureLayout(
        scrollViewRef.current,
        (left, top, width, height) => {
          const scrollToX = left - screenWidth / 2 + width / 2;
          scrollViewRef.current.scrollTo({
            x: scrollToX,
            animated: true,
          });
          if (!moment(selectedDate).isSame(moment(), "day")) {
            setSelectedDate(moment().toDate());
          }
        },
        () => {
          console.log("Measurement failed for today's date item.");
        }
      );
    }
  }, [dates, selectedDate]);

  useEffect(() => {
    // Initial fetch and scroll on component mount/focus
    const unsubscribeFocus = navigation.addListener("focus", () => {
      setDates(generateDates());
      scrollToToday();
      fetchData(); // This will return the combined unsubscribe function
    });

    // Clean up when component unmounts or loses focus
    return () => {
      unsubscribeFocus();
      // fetchData's returned unsubscribe function is called here if it returns a function
    };
  }, [navigation, generateDates, scrollToToday, fetchData]);

  // This useEffect ensures data re-fetches when selectedDate or patientId changes
  useEffect(() => {
    const unsubscribe = fetchData(); // fetchData now returns an unsubscribe function
    return () => unsubscribe(); // Call it on unmount
  }, [selectedDate, patientId, fetchData]);

  const handleDateSelect = (date) => {
    setSelectedDate(date);
  };

  const openViewMedicationModal = (med) => {
    setMedicationToView(med);
    setIsViewMedicationModalVisible(true);
  };

  const openViewAppointmentModal = (appointment) => {
    setAppointmentToView(appointment);
    setIsViewAppointmentModalVisible(true);
  };

  return (
    <SafeAreaView style={{ backgroundColor: "white", flex: 1 }}>
      <Text style={[globalStyles.appBarTitle, { textAlign: "center" }]}>
        {patientNickname ? `${patientNickname}'s Schedule` : "Patient Schedule"}
      </Text>

      {/* Date Picker */}
      <ScrollView
        horizontal
        ref={scrollViewRef}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.datePickerContainer}
      >
        {dates.map((item, index) => {
          const isSelected = moment(selectedDate).isSame(item.date, "day");
          const isToday = moment().isSame(item.date, "day");

          return (
            <TouchableOpacity
              key={index}
              ref={(el) => (dateItemRefs.current[index] = el)}
              style={[
                styles.dateItem,
                isSelected && { backgroundColor: Colors.PRIMARY },
                isToday && styles.todayMark,
              ]}
              onPress={() => handleDateSelect(item.date)}
            >
              <Text
                style={[
                  styles.dateWeekday,
                  isSelected && { color: "#fff" },
                  isToday && styles.todayWeekdayText,
                ]}
              >
                {item.weekday}
              </Text>
              <View
                style={[
                  styles.dateContainer,
                  isSelected && { backgroundColor: "#00a85a" },
                  isToday && styles.todayDateContainer,
                ]}
              >
                <Text
                  style={[
                    styles.dateDay,
                    isSelected && { color: "#FFF" },
                    isToday && styles.todayDateText,
                  ]}
                >
                  {item.day}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Main Content */}
      <ScrollView contentContainerStyle={styles.mainContentContainer}>
        {/* Water Intake Section (View Only) */}
        <View style={styles.sectionContainer}>
          <Text style={styles.header}>Water Intake</Text>
          <View style={styles.waterIntakeContainer}>
            <MaterialIcons name="water" size={30} color={Colors.ACCENT} />
            <Text style={styles.waterIntakeText}>
              {waterIntake} / 8 glasses
            </Text>
          </View>
        </View>

        {/* Medication Section */}
        <View style={styles.sectionContainer}>
          <View style={styles.headerView}>
            <Text style={styles.header}>Medications</Text>
          </View>

          {medications.length > 0 ? (
            medications.map((med) => (
              <View key={med.firestoreId} style={styles.medicationBanner}>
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
                {med.taken && (
                  <MaterialIcons
                    name="check-circle"
                    size={24}
                    color="#00c851"
                    style={styles.medicationTakenIndicator}
                  />
                )}
              </View>
            ))
          ) : (
            <EmptyState />
          )}
        </View>

        {/* Appointments Section */}
        <View style={styles.sectionContainer}>
          <View style={styles.headerView}>
            <Text style={styles.header}>Appointments</Text>
          </View>

          {appointments.length > 0 ? (
            appointments.map((appointment) => (
              <View
                key={appointment.firestoreId}
                style={styles.appointmentBanner}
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
                    {/* Fixed: Wrapped the comma and second text part in a <Text> component */}
                    <Text style={styles.appointmentDoctor}>
                      {moment(appointment.date).format("Do MMMM")},
                      <Text>
                        {" "}
                        {moment(appointment.time, "h:mm A").format("h:mm A")}
                      </Text>
                    </Text>
                  </View>
                </View>
                <Image source={appointmentBg} style={styles.appointmentImage} />
              </View>
            ))
          ) : (
            <EmptyStateAppointment />
          )}
        </View>
      </ScrollView>

      {/* View Medication Modal (Simplified) */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isViewMedicationModalVisible}
        onRequestClose={() => setIsViewMedicationModalVisible(false)}
      >
        <View style={styles.modalCenteredView}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Medication Details</Text>
            {medicationToView && (
              <ScrollView style={styles.modalContent}>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Name:</Text>
                  {medicationToView.name}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Type:</Text>
                  {medicationToView.type || "N/A"}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Dose:</Text>
                  {medicationToView.dose || "N/A"}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Time:</Text>
                  {medicationToView.time}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Date:</Text>
                  {medicationToView.date}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Status:</Text>
                  {medicationToView.taken
                    ? `Taken at ${medicationToView.takenTime || "N/A"}`
                    : "Not Taken"}
                </Text>
              </ScrollView>
            )}
            <TouchableOpacity
              style={[styles.modalButton, styles.buttonClose]}
              onPress={() => setIsViewMedicationModalVisible(false)}
            >
              <Text style={styles.textStyle}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* View Appointment Modal (Simplified) */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isViewAppointmentModalVisible}
        onRequestClose={() => setIsViewAppointmentModalVisible(false)}
      >
        <View style={styles.modalCenteredView}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Appointment Details</Text>
            {appointmentToView && (
              <ScrollView style={styles.modalContent}>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Title:</Text>
                  {appointmentToView.title}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Doctor:</Text>
                  {appointmentToView.doctorName || "N/A"}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Location:</Text>
                  {appointmentToView.location || "N/A"}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Time:</Text>
                  {appointmentToView.time}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Date:</Text>
                  {appointmentToView.date}
                </Text>
              </ScrollView>
            )}
            <TouchableOpacity
              style={[styles.modalButton, styles.buttonClose]}
              onPress={() => setIsViewAppointmentModalVisible(false)}
            >
              <Text style={styles.textStyle}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// --- Stylesheet for PatientSchedule (caregiver view) ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "white",
  },
  mainContentContainer: {
    paddingHorizontal: 22,
    paddingVertical: 30,
    flexGrow: 1,
    justifyContent: "flex-start",
    flexDirection: "column",
  },
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: Colors.LIGHT_GRAY,
  },
  appBarTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.PRIMARY,
  },
  profileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    overflow: "hidden",
    padding: 0,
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
    alignItems: "center",
    justifyContent: "center",
  },
  dateDay: {
    fontSize: 27,
    fontWeight: "900",
    color: "#000",
    marginTop: -6,
  },

  // --- New Styles for Today's Date ---
  todayMark: {
    borderColor: "black", // A noticeable color for today's border
    //borderRightWidth: 5,
    //borderLeftWidth: 5,
    borderBottomWidth: 5,
  },
  todayWeekdayText: {
    marginTop: 5,
  },
  todayDateContainer: {
    width: "100%",
    height: 58,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  todayDateText: {},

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
  modalCenteredView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalView: {
    margin: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 35,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: "85%",
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    color: Colors.PRIMARY,
  },
  modalContent: {
    width: "100%",
    paddingBottom: 20,
  },
  modalText: {
    fontSize: 16,
    marginBottom: 10,
    lineHeight: 24,
    color: Colors.TEXT_COLOR,
  },
  modalLabel: {
    fontWeight: "bold",
    color: Colors.DARK_GRAY,
  },
  modalButton: {
    borderRadius: 20,
    padding: 10,
    elevation: 2,
    marginTop: 15,
  },
  buttonClose: {
    backgroundColor: Colors.PRIMARY,
    width: "80%",
    alignItems: "center",
  },
  textStyle: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center",
    fontSize: 16,
  },
});

export default PatientSchedule;
