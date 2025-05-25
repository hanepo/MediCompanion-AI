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
  orderBy, // Import orderBy for sorting query results
  getDoc, // Import getDoc for fetching single documents
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig"; // Ensure Firebase is properly configured
import globalStyles from "../StyleFolder/stylesheet";
import moment from "moment"; // Import moment for date/time handling
import Colors from "../constants/Colors";

const headerImage = require("../assets/profile.png"); // Assuming this is the caregiver's profile image

const AdminPage = ({ navigation }) => {
  const [patientList, setPatientList] = useState([]); // List of linked patients
  const [notificationList, setNotificationList] = useState([]); // Notifications (can be real-time later)
  const [newPatientEmail, setNewPatientEmail] = useState(""); // Email input for adding a patient

  // Function to fetch linked patients and their relevant daily data
  const fetchLinkedPatients = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        console.log("User not authenticated for caregiver dashboard.");
        setPatientList([]); // Clear patient list if not authenticated
        return;
      }

      const caregiverRef = doc(db, "caregivers", user.uid);
      const patientsSubcollectionRef = collection(caregiverRef, "patients");
      const patientsSnapshot = await getDocs(patientsSubcollectionRef);

      const todayFormatted = moment().format("YYYY-MM-DD");

      // Use Promise.all to fetch details for all patients concurrently
      const patientsPromises = patientsSnapshot.docs.map(async (patientDoc) => {
        const patientId = patientDoc.id; // The document ID is the patient's UID

        // 1. Fetch full user details from the 'users' collection
        const userDocRef = doc(db, "users", patientId);
        const userDocSnap = await getDoc(userDocRef);

        let patientDetails = {
          id: patientId,
          linkedAt: patientDoc.data().linkedAt, // Data from caregiver's patients subcollection
          nickname: userDocSnap.exists() ? userDocSnap.data().nickname : "N/A",
          icNumber: userDocSnap.exists() ? userDocSnap.data().icNumber : "N/A",
          profilePic:
            userDocSnap.exists() && userDocSnap.data().profilePic
              ? userDocSnap.data().profilePic
              : "https://placehold.co/60x60/cccccc/000000?text=P", // Default placeholder if no profile pic
        };

        // 2. Fetch upcoming medication for today
        const medicationsRef = collection(
          db,
          "users",
          patientId,
          "medications"
        );
        const qMedications = query(
          medicationsRef,
          where("date", "==", todayFormatted),
          where("taken", "==", false), // Only untaken medications
          orderBy("time") // Order by time to easily find the next one
        );
        const medicationSnapshot = await getDocs(qMedications);

        let upcomingMedication = null;
        if (!medicationSnapshot.empty) {
          // Find the first untaken medication that is in the future
          const now = moment();
          const nextMed = medicationSnapshot.docs.find((medDoc) => {
            const medTime = moment(medDoc.data().time, "h:mm A");
            return medTime.isAfter(now);
          });

          if (nextMed) {
            upcomingMedication = {
              name: nextMed.data().name,
              time: nextMed.data().time,
            };
          }
        }
        patientDetails.upcomingMedication = upcomingMedication;

        // 3. (Optional) Fetch missed medications for today - Example
        const qMissedMedications = query(
          medicationsRef,
          where("date", "==", todayFormatted),
          where("taken", "==", false),
          where("time", "<", moment().format("h:mm A")) // Medications that should have been taken by now
        );
        const missedMedicationSnapshot = await getDocs(qMissedMedications);
        patientDetails.missedMedicationCount = missedMedicationSnapshot.size;

        // 4. (Optional) Fetch upcoming appointment for today - Example
        const appointmentsRef = collection(
          db,
          "users",
          patientId,
          "appointments"
        );
        const qAppointments = query(
          appointmentsRef,
          where("date", "==", todayFormatted),
          orderBy("time")
        );
        const appointmentSnapshot = await getDocs(qAppointments);

        let upcomingAppointment = null;
        if (!appointmentSnapshot.empty) {
          const now = moment();
          const nextApp = appointmentSnapshot.docs.find((appDoc) => {
            const appDateTime = moment(
              `${appDoc.data().date} ${appDoc.data().time}`,
              "YYYY-MM-DD h:mm A"
            );
            return appDateTime.isAfter(now);
          });
          if (nextApp) {
            upcomingAppointment = `${nextApp.data().title} at ${
              nextApp.data().time
            }`;
          }
        }
        patientDetails.upcomingAppointment = upcomingAppointment;

        return patientDetails;
      });

      const fetchedPatients = await Promise.all(patientsPromises);
      setPatientList(fetchedPatients);
    } catch (error) {
      console.error("Failed to fetch linked patients:", error);
      Alert.alert("Error", "Failed to fetch linked patients: " + error.message);
    }
  };

  // Use useFocusEffect to refetch data when the screen is focused
  // This is better than useEffect with patientList dependency for navigation
  useFocusEffect(
    React.useCallback(() => {
      fetchLinkedPatients();
      // You can add onSnapshot listeners here for real-time notifications
      // if you have a 'notifications' collection for caregivers.
      // For this example, notificationList remains static.
      return () => {
        // Cleanup any real-time listeners here if they were set up
      };
    }, []) // Empty dependency array means it runs on mount and when screen is focused
  );

  // Handle adding a new patient by email (now sends an invitation)
  const handleAddPatient = async () => {
    if (!newPatientEmail.trim()) {
      Alert.alert("Error", "Please enter a valid patient email.");
      return;
    }

    try {
      const user = auth.currentUser; // This is the caregiver
      if (!user) {
        Alert.alert("Error", "Caregiver not authenticated.");
        return;
      }

      // 1. Find the patient's UID by email
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", newPatientEmail.trim()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        Alert.alert(
          "Error",
          "No user found with this email. Please ensure the email is correct."
        );
        return;
      }

      const patientDoc = querySnapshot.docs[0];
      const patientData = patientDoc.data();
      const patientId = patientDoc.id; // This is the patient's UID

      // 2. Prevent inviting themselves (optional but good practice)
      if (patientId === user.uid) {
        Alert.alert(
          "Error",
          "You cannot send an invitation to your own account."
        );
        return;
      }

      // 3. Get caregiver's details (for the invitation message)
      const caregiverDocSnap = await getDoc(doc(db, "caregivers", user.uid));
      const caregiverData = caregiverDocSnap.exists()
        ? caregiverDocSnap.data()
        : { name: "Your Caregiver App" };

      // 4. Check for existing pending invitations from this caregiver to this patient
      const pendingInvitationsRef = collection(
        db,
        "users",
        patientId,
        "pendingCaregiverInvitations"
      );
      const qExistingInvitation = query(
        pendingInvitationsRef,
        where("caregiverId", "==", user.uid),
        where("status", "==", "pending")
      );
      const existingInvitationSnapshot = await getDocs(qExistingInvitation);

      if (!existingInvitationSnapshot.empty) {
        Alert.alert(
          "Already Invited",
          `An invitation has already been sent to ${
            patientData.nickname || patientData.email
          }.`
        );
        setNewPatientEmail("");
        return;
      }

      // 5. Check if already linked (patient already accepted a previous invitation)
      const existingPatientLinkRef = doc(
        db,
        "caregivers",
        user.uid,
        "patients",
        patientId
      );
      const existingPatientLinkSnap = await getDoc(existingPatientLinkRef);
      if (existingPatientLinkSnap.exists()) {
        Alert.alert(
          "Already Linked",
          `${
            patientData.nickname || patientData.email
          } is already linked to your account. No invitation needed.`
        );
        setNewPatientEmail("");
        return;
      }

      // 6. Send the invitation (create a document in patient's pending invitations)
      // The invitation ID can be a random string or caregiver's UID, or auto-generated
      const invitationId = doc(pendingInvitationsRef).id; // Auto-generate an ID

      await setDoc(doc(pendingInvitationsRef, invitationId), {
        caregiverId: user.uid,
        caregiverEmail: user.email,
        caregiverName: caregiverData.name || "Caregiver", // Include caregiver's name if available
        status: "pending", // 'pending', 'accepted', 'declined'
        sentAt: new Date().toISOString(),
      });

      Alert.alert(
        "Invitation Sent",
        `An invitation has been sent to ${
          patientData.nickname || patientData.email
        }. They will need to accept it to link accounts.`
      );
      setNewPatientEmail("");
      // No need to call fetchLinkedPatients() here, as linking hasn't occurred yet
    } catch (error) {
      console.error("Failed to send invitation:", error);
      Alert.alert("Error", "Failed to send invitation: " + error.message);
    }
  };

  // Handle sending a reminder to a patient (simulated)
  const handleSendReminder = (patient) => {
    Alert.alert(
      "Send Reminder",
      `Send a reminder to ${
        patient.nickname || patient.email
      } about their medication?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Send", onPress: () => sendReminder(patient) },
      ]
    );
  };

  const sendReminder = (patient) => {
    // In a real app, this would trigger a push notification or other alert
    Alert.alert(
      "Reminder Sent",
      `Reminder sent to ${patient.nickname || patient.email}.`
    );
  };

  // Handle calling a patient (simulated)
  const handleCallPatient = (patient) => {
    Alert.alert(
      "Call Patient",
      `Call ${patient.nickname || patient.email} to check on them?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Call", onPress: () => callPatient(patient) },
      ]
    );
  };

  const callPatient = (patient) => {
    // In a real app, this would open the phone dialer
    Alert.alert(
      "Calling Patient",
      `Calling ${patient.nickname || patient.email}...`
    );
  };

  // Handle viewing patient details
  const handleViewDetails = (patient) => {
    // Navigate to the PatientDetailsScreen and pass the patient data
    navigation.navigate("PatientDetails", {
      patientId: patient.id,
      patientNickname: patient.nickname,
    });
  };

  // Calculate the age of patient from IC Number (assuming IC format YYMMDD-XX-XXXX)
  const calculateAge = (icNumber) => {
    if (!icNumber || icNumber.length < 6) return "N/A";

    const birthYearDigits = parseInt(icNumber.substring(0, 2), 10);
    const birthMonth = parseInt(icNumber.substring(2, 4), 10);
    const birthDay = parseInt(icNumber.substring(4, 6), 10);

    const currentYear = new Date().getFullYear();
    // Determine full birth year (e.g., 98 -> 1998, 01 -> 2001)
    const fullBirthYear =
      birthYearDigits > currentYear % 100
        ? 1900 + birthYearDigits
        : 2000 + birthYearDigits;

    const birthDate = new Date(fullBirthYear, birthMonth - 1, birthDay); // Month is 0-indexed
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
        {/* Display Upcoming Medication */}
        {item.upcomingMedication ? (
          <Text style={styles.upcomingMedicationText}>
            Next Med: {item.upcomingMedication.name} at{" "}
            {item.upcomingMedication.time}
          </Text>
        ) : (
          <Text style={styles.noUpcomingMedicationText}>
            No upcoming meds today.
          </Text>
        )}
        {/* Display Missed Medications Count */}
        {item.missedMedicationCount > 0 && (
          <Text style={styles.missedMedication}>
            Missed: {item.missedMedicationCount} doses today
          </Text>
        )}
        {/* Display Upcoming Appointment */}
        {item.upcomingAppointment ? (
          <Text style={styles.upcomingAppointmentText}>
            Appt: {item.upcomingAppointment}
          </Text>
        ) : (
          <Text style={styles.noUpcomingAppointmentText}>
            No upcoming appointments today.
          </Text>
        )}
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
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() =>
            navigation.navigate("PatientSchedule", {
              patientId: item.id,
              patientNickname: item.nickname,
            })
          }
        >
          <Text style={styles.actionButtonText}>View Schedule</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>Generate Report</Text>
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
        <Text style={globalStyles.appBarTitle}>Caregiver Dashboard</Text>
        <TouchableOpacity onPress={() => navigation.navigate("AdminSettings")}>
          <Image source={headerImage} style={globalStyles.profileIcon} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        {/* List of Patients Being Monitored */}
        <Text style={styles.sectionTitle}>Patients Being Monitored</Text>
        {patientList.length > 0 ? (
          <FlatList
            data={patientList}
            renderItem={renderPatientItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false} // Disable FlatList scrolling as it's inside a ScrollView
            ListEmptyComponent={() => (
              <Text style={styles.noPatientsText}>
                No patients linked yet. Add a patient below!
              </Text>
            )}
          />
        ) : (
          <Text style={styles.noPatientsText}>
            No patients linked yet. Add a patient below!
          </Text>
        )}

        {/* Add New Patient */}
        <Text style={styles.sectionTitle}>Add New Patient</Text>
        <View style={styles.addPatientContainer}>
          <TextInput
            style={styles.input}
            placeholder="Enter Patient Email"
            value={newPatientEmail}
            onChangeText={setNewPatientEmail}
            keyboardType="email-address"
            autoCapitalize="none" // Important for emails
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
        {notificationList.length > 0 ? (
          <FlatList
            data={notificationList}
            renderItem={renderNotificationItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false} // Disable FlatList scrolling as it's inside a ScrollView
            ListEmptyComponent={() => (
              <Text style={styles.noNotificationsText}>
                No new alerts or notifications.
              </Text>
            )}
          />
        ) : (
          <Text style={styles.noNotificationsText}>
            No new alerts or notifications.
          </Text>
        )}
      </ScrollView>
    </View>
  );
};

export default AdminPage;

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "white", // Ensure background color for scrollview
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.PRIMARY,
    marginBottom: 10,
    marginTop: 15, // Add some top margin to separate sections
  },
  patientItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#eef0f4",
    borderRadius: 35,
    marginBottom: 10,
  },
  patientProfilePic: {
    width: 60, // Slightly larger
    height: 60,
    borderRadius: 30, // Half of width/height for perfect circle
    marginRight: 15,
    backgroundColor: "#E0EAE4", // Placeholder background
    resizeMode: "cover", // Ensure image covers the area
  },
  patientInfo: {
    flex: 1,
    justifyContent: "center", // Center content vertically
  },
  patientName: {
    fontSize: 18, // Slightly larger
    fontWeight: "bold",
    color: "#333",
  },
  patientAge: {
    fontSize: 14,
    color: "#555",
    marginBottom: 5, // Space below age
  },
  upcomingMedicationText: {
    // Style for upcoming medication
    fontSize: 14,
    color: "#2E7D32", // Green for positive info
    fontWeight: "600",
    marginBottom: 5,
  },
  noUpcomingMedicationText: {
    // Style for no upcoming medication
    fontSize: 14,
    color: "#888",
    fontStyle: "italic",
    marginBottom: 5,
  },
  missedMedication: {
    fontSize: 14,
    color: "#FF5252", // Red for missed
    fontWeight: "600", // Make it stand out
    marginBottom: 5,
  },
  upcomingAppointmentText: {
    // Style for upcoming appointment
    fontSize: 14,
    color: "#007BFF", // Blue for appointments
    fontWeight: "600",
    marginBottom: 5,
  },
  noUpcomingAppointmentText: {
    // Style for no upcoming appointment
    fontSize: 14,
    color: "#888",
    fontStyle: "italic",
    marginBottom: 5,
  },
  patientActions: {
    flexDirection: "column",
    gap: 8, // Increased gap
    marginLeft: 10, // Space from patient info
  },
  actionButton: {
    backgroundColor: Colors.PRIMARY,
    paddingVertical: 8, // Increased padding
    paddingHorizontal: 12, // Increased padding
    borderRadius: 8, // Slightly more rounded
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonText: {
    color: "#FFF",
    fontSize: 13, // Slightly larger font
    fontWeight: "bold",
  },
  notificationItem: {
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    shadowColor: "#000", // Add shadow
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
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
    backgroundColor: "#FFF", // Add background
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    shadowColor: "#000", // Add shadow
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  input: {
    flex: 1,
    padding: 10,
    backgroundColor: "#F9F9F9", // Lighter background for input
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CCC",
    marginRight: 10,
    fontSize: 16,
  },
  addPatientButton: {
    backgroundColor: Colors.PRIMARY, // Darker green for add button
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  addPatientButtonText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  noPatientsText: {
    textAlign: "center",
    color: "#888",
    fontSize: 15,
    marginTop: 10,
    marginBottom: 20,
    fontStyle: "italic",
  },
  noNotificationsText: {
    textAlign: "center",
    color: "#888",
    fontSize: 15,
    marginTop: 10,
    marginBottom: 20,
    fontStyle: "italic",
  },
});
