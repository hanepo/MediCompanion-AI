import React, { useState, useEffect } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Image,
  TextInput,
} from "react-native";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig"; // Ensure Firebase is properly configured
import globalStyles from "../StyleFolder/stylesheet";

const headerImage = require("../assets/user.png");

const AdminPage = ({ navigation }) => {
  const [patientList, setPatientList] = useState([]); // List of linked patients
  const [notificationList, setNotificationList] = useState([]); // Notifications
  const [newPatientEmail, setNewPatientEmail] = useState(""); // Email input for adding a patient

  // Fetch linked patients for the caregiver
  useEffect(() => {
    const fetchLinkedPatients = async () => {
      try {
        const user = auth.currentUser;
        if (!user) {
          Alert.alert("Error", "User not authenticated.");
          return;
        }

        const caregiverRef = doc(db, "caregivers", user.uid);
        const patientsRef = collection(caregiverRef, "patients");
        const patientsSnapshot = await getDocs(patientsRef);

        const patientsData = patientsSnapshot.docs.map((doc) => ({
          id: doc.id || Math.random().toString(36).substring(7), // Ensure a unique ID
          ...doc.data(),
        }));

        setPatientList(patientsData);
      } catch (error) {
        console.error("Failed to fetch linked patients:", error);
        Alert.alert("Error", "Failed to fetch linked patients.");
      }
    };

    fetchLinkedPatients();
  }, [patientList]); // Adding dependency to refresh the state

  // Handle adding a new patient by email
  const handleAddPatient = async () => {
    if (!newPatientEmail) {
      Alert.alert("Error", "Please enter an email.");
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "User not authenticated.");
        return;
      }

      // Query Firestore to find the patient by email in the `users` collection
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", newPatientEmail));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        Alert.alert("Error", "No patient found with this email.");
        return;
      }

      // Get the patient document
      const patientDoc = querySnapshot.docs[0];
      const patientData = patientDoc.data();
      const patientId = patientDoc.id;

      // Link the patient to the caregiver
      const caregiverRef = doc(db, "caregivers", user.uid);
      const patientsSubcollectionRef = collection(caregiverRef, "patients");

      await setDoc(doc(patientsSubcollectionRef, patientId), {
        ...patientData,
        linkedAt: new Date().toISOString(),
      });

      // Update the patient list
      setPatientList((prevPatients) => [
        ...prevPatients,
        { id: patientId, ...patientData },
      ]);

      Alert.alert("Success", `Patient ${patientData.name} has been linked.`);
      setNewPatientEmail("");
    } catch (error) {
      console.error("Failed to add patient:", error);
      Alert.alert("Error", "Failed to add patient.");
    }
  };

  // Handle sending a reminder to a patient
  const handleSendReminder = (patient) => {
    Alert.alert(
      "Send Reminder",
      `Send a reminder to ${patient.name} about their medication?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Send", onPress: () => sendReminder(patient) },
      ]
    );
  };

  const sendReminder = (patient) => {
    // Simulate sending a reminder (e.g., via API call)
    Alert.alert("Reminder Sent", `Reminder sent to ${patient.name}.`);
  };

  // Handle calling a patient
  const handleCallPatient = (patient) => {
    Alert.alert("Call Patient", `Call ${patient.name} to check on them?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Call", onPress: () => callPatient(patient) },
    ]);
  };

  const callPatient = (patient) => {
    // Simulate calling the patient (e.g., via phone dialer)
    Alert.alert("Calling Patient", `Calling ${patient.name}...`);
  };

  // Handle viewing patient details
  const handleViewDetails = (patient) => {
    // Navigate to the PatientDetailsScreen and pass the patient data
    navigation.navigate("PatientDetails", { patientId: patient.id });
  };

  //calculate the age of patient
  const calculateAge = (icNumber) => {
    if (!icNumber || icNumber.length < 6) return "N/A";

    const birthYear = parseInt(icNumber.substring(0, 2), 10);
    const birthMonth = parseInt(icNumber.substring(2, 4), 10);
    const birthDay = parseInt(icNumber.substring(4, 6), 10);

    // Convert YY to YYYY (handle 2000s and 1900s)
    const currentYear = new Date().getFullYear();
    const fullBirthYear =
      birthYear > currentYear % 100 ? 1900 + birthYear : 2000 + birthYear;

    const birthDate = new Date(fullBirthYear, birthMonth - 1, birthDay);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();

    // Adjust age if birthday hasn't occurred yet this year
    if (
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() &&
        today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  // Render Patient Item
  const renderPatientItem = ({ item }) => (
    <View style={styles.patientItem}>
      <Image
        source={{ uri: item.profilePic }}
        style={styles.patientProfilePic}
      />
      <View style={styles.patientInfo}>
        <Text style={styles.patientName}>{item.nickname}</Text>
        <Text style={styles.patientAge}>
          Age: {calculateAge(item.icNumber)}
        </Text>
        <Text style={styles.patientSummary}>
          Last Medication: {item.lastMedication || "N/A"}
        </Text>
        {item.missedMedication && (
          <Text style={styles.missedMedication}>
            Missed: {item.missedMedication}
          </Text>
        )}
        <Text style={styles.upcomingAppointment}>
          {item.upcomingAppointment || "No upcoming appointments"}
        </Text>
      </View>
      <View style={styles.patientActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleSendReminder(item)}
        >
          <Text style={styles.actionButtonText}>Send Reminder</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleCallPatient(item)}
        >
          <Text style={styles.actionButtonText}>Call</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleViewDetails(item)}
        >
          <Text style={styles.actionButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>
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
        <Text style={globalStyles.appBarTitle}>Admin Dashboard</Text>
        <TouchableOpacity onPress={() => navigation.navigate("AdminSettings")}>
          <Image source={headerImage} style={globalStyles.profileIcon} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        {/* List of Patients Being Monitored */}
        <Text style={styles.sectionTitle}>Patients Being Monitored</Text>
        <FlatList
          data={patientList}
          renderItem={renderPatientItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />

        {/* Add New Patient */}
        <Text style={styles.sectionTitle}>Add New Patient</Text>
        <View style={styles.addPatientContainer}>
          <TextInput
            style={styles.input}
            placeholder="Enter Patient Email"
            value={newPatientEmail}
            onChangeText={setNewPatientEmail}
            keyboardType="email-address"
          />
          <TouchableOpacity
            style={styles.addPatientButton}
            onPress={handleAddPatient}
          >
            <Text style={styles.addPatientButtonText}>Add Patient</Text>
          </TouchableOpacity>
        </View>

        {/* Real-Time Alerts & Notifications */}
        <Text style={styles.sectionTitle}>
          Real-Time Alerts & Notifications
        </Text>
        <FlatList
          data={notificationList}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />
      </ScrollView>
    </View>
  );
};

export default AdminPage;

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
  patientItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  patientProfilePic: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  patientAge: {
    fontSize: 14,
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
  upcomingAppointment: {
    fontSize: 14,
    color: "#2E7D32",
  },
  patientActions: {
    flexDirection: "column",
    gap: 5,
  },
  actionButton: {
    backgroundColor: "#64C23D",
    padding: 5,
    borderRadius: 5,
    alignItems: "center",
  },
  actionButtonText: {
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
  addPatientContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  input: {
    flex: 1,
    padding: 10,
    backgroundColor: "#FFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    marginRight: 10,
  },
  addPatientButton: {
    backgroundColor: "#64C23D",
    padding: 10,
    borderRadius: 10,
  },
  addPatientButtonText: {
    color: "#FFF",
    fontWeight: "bold",
  },
});
