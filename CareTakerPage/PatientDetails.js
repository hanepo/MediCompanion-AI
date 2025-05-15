import React, { useEffect, useState } from "react";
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
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebaseConfig"; // Ensure Firebase is properly configured
import globalStyles from "../StyleFolder/stylesheet";

const headerImage = require("../assets/user.png");

const PatientDetailsScreen = ({ route, navigation }) => {
  const { patientId } = route.params; // Get the patient ID from the route params
  const [patient, setPatient] = useState(null);
  const [medicationList, setMedicationList] = useState([]);
  const [appointmentList, setAppointmentList] = useState([]);
  const [healthReportList, setHealthReportList] = useState([]);

  // Fetch patient details from Firestore
  useEffect(() => {
    const fetchPatientDetails = async () => {
      try {
        const patientRef = doc(db, "patients", patientId);
        const patientDoc = await getDoc(patientRef);

        if (patientDoc.exists()) {
          const patientData = patientDoc.data();
          setPatient({
            id: patientDoc.id,
            ...patientData,
          });

          // Fetch medications
          const medicationsRef = collection(
            db,
            "patients",
            patientId,
            "medications"
          );
          const medicationsSnapshot = await getDocs(medicationsRef);
          const medicationsData = medicationsSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setMedicationList(medicationsData);

          // Fetch appointments
          const appointmentsRef = collection(
            db,
            "patients",
            patientId,
            "appointments"
          );
          const appointmentsSnapshot = await getDocs(appointmentsRef);
          const appointmentsData = appointmentsSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setAppointmentList(appointmentsData);

          // Fetch water intake
          const waterIntakeRef = doc(
            db,
            "patients",
            patientId,
            "waterIntake",
            selectedDate
          );
          const waterIntakeDoc = await getDoc(waterIntakeRef);
          if (waterIntakeDoc.exists()) {
            setWaterIntake(waterIntakeDoc.data().amount);
          } else {
            setWaterIntake(0);
          }
        } else {
          Alert.alert("Error", "Patient not found.");
          navigation.goBack();
        }
      } catch (error) {
        console.error("Failed to fetch patient details:", error);
        Alert.alert("Error", "Failed to fetch patient details.");
      }
    };

    fetchPatientDetails();
  }, [patientId]);

  // Handle sending a reminder for a medication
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

  // Handle removing the patient
  const handleRemovePatient = () => {
    Alert.alert(
      "Remove Patient",
      `Are you sure you want to remove ${patient?.name} from your care?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          onPress: () => {
            // Simulate removing the patient (e.g., via API call)
            Alert.alert(
              "Patient Removed",
              `${patient?.name} has been removed.`
            );
            // Navigate back to the previous screen
            navigation.goBack();
          },
        },
      ]
    );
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

  // Render Appointment Item
  const renderAppointmentItem = ({ item }) => (
    <View style={styles.appointmentItem}>
      <Text style={styles.appointmentTitle}>{item.title}</Text>
      <Text style={styles.appointmentDate}>{item.date}</Text>
    </View>
  );

  // Render Health Report Item
  const renderHealthReportItem = ({ item }) => (
    <View style={styles.healthReportItem}>
      <Text style={styles.healthReportWeek}>{item.week}</Text>
      <Text style={styles.healthReportAdherence}>
        Adherence: {item.adherence}
      </Text>
      <Text style={styles.healthReportMissedDoses}>
        Missed Doses: {item.missedDoses}
      </Text>
    </View>
  );

  if (!patient) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading patient details...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F5F8FC" }}>
      {/* App Bar */}
      <View style={globalStyles.appBar}>
        {/* Back Button */}
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Image
            source={require("../assets/back.png")}
            style={globalStyles.profileIcon}
          />
        </TouchableOpacity>

        <Text style={globalStyles.appBarTitle}>Patient Details</Text>

        {/* Profile Icon */}
        <TouchableOpacity onPress={() => navigation.navigate("AdminSettings")}>
          <Image source={headerImage} style={globalStyles.profileIcon} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Patient Name & Health Overview */}
        <View style={styles.patientHeader}>
          <Image
            source={{ uri: patient.profilePic }}
            style={styles.patientProfilePic}
          />
          <View style={styles.patientInfo}>
            <Text style={styles.patientName}>{patient.name}</Text>
            <Text style={styles.patientAge}>Age: {patient.age}</Text>
            <Text style={styles.patientSummary}>
              Last Medication: {patient.lastMedication}
            </Text>
            {patient.missedMedication && (
              <Text style={styles.missedMedication}>
                Missed: {patient.missedMedication}
              </Text>
            )}
          </View>
        </View>

        {/* Medication Reminders */}
        <Text style={styles.sectionTitle}>Medication Reminders</Text>
        <FlatList
          data={medicationList}
          renderItem={renderMedicationItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />

        {/* Appointments & Doctor Visits */}
        <Text style={styles.sectionTitle}>Upcoming Appointments</Text>
        <FlatList
          data={appointmentList}
          renderItem={renderAppointmentItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />

        {/* Health Reports & Trends */}
        <Text style={styles.sectionTitle}>Health Reports & Trends</Text>
        <FlatList
          data={healthReportList}
          renderItem={renderHealthReportItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />

        {/* Remove Patient Button */}
        <TouchableOpacity
          style={styles.removePatientButton}
          onPress={handleRemovePatient}
        >
          <Text style={styles.removePatientButtonText}>Remove Patient</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

export default PatientDetailsScreen;

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  patientHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  patientProfilePic: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 15,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  patientAge: {
    fontSize: 16,
    color: "#555",
  },
  patientSummary: {
    fontSize: 14,
    color: "#555",
  },
  missedMedication: {
    fontSize: 14,
    color: "#FF5252",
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
  appointmentItem: {
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  appointmentTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  appointmentDate: {
    fontSize: 14,
    color: "#555",
  },
  healthReportItem: {
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  healthReportWeek: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  healthReportAdherence: {
    fontSize: 14,
    color: "#555",
  },
  healthReportMissedDoses: {
    fontSize: 14,
    color: "#555",
  },
  removePatientButton: {
    backgroundColor: "#FF5252",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
  },
  removePatientButtonText: {
    color: "#FFF",
    fontWeight: "bold",
  },
});
