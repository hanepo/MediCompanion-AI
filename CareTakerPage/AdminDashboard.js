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
  Modal, // Import Modal
} from "react-native";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  orderBy,
  getDoc,
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import globalStyles from "../StyleFolder/stylesheet";
import moment from "moment";
import Colors from "../constants/Colors";

const headerImage = require("../assets/profile.png");

const AdminPage = ({ navigation }) => {
  const [patientList, setPatientList] = useState([]);
  const [notificationList, setNotificationList] = useState([]);
  const [newPatientEmail, setNewPatientEmail] = useState("");

  // State for the patient details modal
  const [isPatientDetailsModalVisible, setIsPatientDetailsModalVisible] =
    useState(false);
  const [selectedPatientDetails, setSelectedPatientDetails] = useState(null);

  const fetchLinkedPatients = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        console.log("User not authenticated for caregiver dashboard.");
        setPatientList([]);
        return;
      }

      const caregiverRef = doc(db, "caregivers", user.uid);
      const patientsSubcollectionRef = collection(caregiverRef, "patients");
      const patientsSnapshot = await getDocs(patientsSubcollectionRef);

      const todayFormatted = moment().format("YYYY-MM-DD");

      const patientsPromises = patientsSnapshot.docs.map(async (patientDoc) => {
        const patientId = patientDoc.id;

        const userDocRef = doc(db, "users", patientId);
        const userDocSnap = await getDoc(userDocRef);

        let patientDetails = {
          id: patientId,
          linkedAt: patientDoc.data().linkedAt,
          nickname: userDocSnap.exists() ? userDocSnap.data().nickname : "N/A",
          email: userDocSnap.exists() ? userDocSnap.data().email : "N/A", // Added email
          phoneNumber: userDocSnap.exists()
            ? userDocSnap.data().phoneNumber
            : "N/A", // Added phoneNumber
          icNumber: userDocSnap.exists() ? userDocSnap.data().icNumber : "N/A",
          gender: userDocSnap.exists() ? userDocSnap.data().gender : "N/A", // Added gender
          // Assuming caregiverName and caregiverPhone might be stored as guardianName/guardianPhone on the patient's user doc
          guardianName: userDocSnap.exists()
            ? userDocSnap.data().caregiverName
            : "N/A", // Renamed for clarity
          guardianPhone: userDocSnap.exists()
            ? userDocSnap.data().caregiverPhone
            : "N/A", // Renamed for clarity
          profilePic:
            userDocSnap.exists() && userDocSnap.data().profilePic
              ? userDocSnap.data().profilePic
              : "https://placehold.co/60x60/cccccc/000000?text=P",
        };

        const medicationsRef = collection(
          db,
          "users",
          patientId,
          "medications"
        );
        const qMedications = query(
          medicationsRef,
          where("date", "==", todayFormatted),
          where("taken", "==", false),
          orderBy("time")
        );
        const medicationSnapshot = await getDocs(qMedications);

        let upcomingMedication = null;
        if (!medicationSnapshot.empty) {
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

        const qMissedMedications = query(
          medicationsRef,
          where("date", "==", todayFormatted),
          where("taken", "==", false),
          where("time", "<", moment().format("h:mm A"))
        );
        const missedMedicationSnapshot = await getDocs(qMissedMedications);
        patientDetails.missedMedicationCount = missedMedicationSnapshot.size;

        const appointmentsRef = collection(
          db,
          "users",
          patientId,
          "appointments"
        );

        // Get today's date in YYYY-MM-DD format for the query
        const today = moment().format("YYYY-MM-DD");

        const qAppointments = query(
          appointmentsRef, // Filter for appointments on or after today's date
          where("date", ">=", today), // Order by date first, then by time for proper chronological order
          orderBy("date"),
          orderBy("time")
        );

        const appointmentSnapshot = await getDocs(qAppointments);

        let upcomingAppointment = null;
        if (!appointmentSnapshot.empty) {
          const now = moment();
          // Find the first appointment document that is in the future
          const nextAppDoc = appointmentSnapshot.docs.find((appDoc) => {
            const appDateTime = moment(
              `${appDoc.data().date} ${appDoc.data().time}`,
              "YYYY-MM-DD h:mm A"
            );
            return appDateTime.isAfter(now);
          });
          if (nextAppDoc) {
            const appointmentData = nextAppDoc.data();
            const formattedDate = moment(appointmentData.date).format("D MMM");
            upcomingAppointment = `${formattedDate}, ${appointmentData.time}`;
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

  useFocusEffect(
    React.useCallback(() => {
      fetchLinkedPatients();
      return () => {};
    }, [])
  );

  const handleAddPatient = async () => {
    if (!newPatientEmail.trim()) {
      Alert.alert("Error", "Please enter a valid patient email.");
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "Caregiver not authenticated.");
        return;
      }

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
      const patientId = patientDoc.id;

      if (patientId === user.uid) {
        Alert.alert(
          "Error",
          "You cannot send an invitation to your own account."
        );
        return;
      }

      const caregiverDocSnap = await getDoc(doc(db, "caregivers", user.uid));
      const caregiverData = caregiverDocSnap.exists()
        ? caregiverDocSnap.data()
        : { name: "Your Caregiver App" };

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

      const invitationId = doc(pendingInvitationsRef).id;

      await setDoc(doc(pendingInvitationsRef, invitationId), {
        caregiverId: user.uid,
        caregiverEmail: user.email,
        caregiverName: caregiverData.name || "Caregiver",
        status: "pending",
        sentAt: new Date().toISOString(),
      });

      Alert.alert(
        "Invitation Sent",
        `An invitation has been sent to ${
          patientData.nickname || patientData.email
        }. They will need to accept it to link accounts.`
      );
      setNewPatientEmail("");
    } catch (error) {
      console.error("Failed to send invitation:", error);
      Alert.alert("Error", "Failed to send invitation: " + error.message);
    }
  };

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
    Alert.alert(
      "Reminder Sent",
      `Reminder sent to ${patient.nickname || patient.email}.`
    );
  };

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
    Alert.alert(
      "Calling Patient",
      `Calling ${patient.nickname || patient.email}...`
    );
  };

  // Modified handleViewDetails to open the modal
  const handleViewDetails = (patient) => {
    setSelectedPatientDetails(patient);
    setIsPatientDetailsModalVisible(true);
  };

  const calculateAge = (icNumber) => {
    if (!icNumber || icNumber.length < 6) return "N/A";

    const birthYearDigits = parseInt(icNumber.substring(0, 2), 10);
    const birthMonth = parseInt(icNumber.substring(2, 4), 10);
    const birthDay = parseInt(icNumber.substring(4, 6), 10);

    const currentYear = new Date().getFullYear();
    const fullBirthYear =
      birthYearDigits > currentYear % 100
        ? 1900 + birthYearDigits
        : 2000 + birthYearDigits;

    const birthDate = new Date(fullBirthYear, birthMonth - 1, birthDay);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();

    if (
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() &&
        today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  const renderPatientItem = ({ item }) => (
    <TouchableOpacity
      style={styles.patientItem}
      onPress={() =>
        navigation.navigate("PatientSchedule", {
          patientId: item.id,
          patientNickname: item.nickname,
        })
      }
    >
      <Image
        source={{ uri: item.profilePic }}
        style={styles.patientProfilePic}
      />
      <View style={styles.patientInfo}>
        <Text style={styles.patientName}>{item.nickname}</Text>
        {/*<Text style={styles.patientAge}>
          Age: {calculateAge(item.icNumber)}
        </Text>*/}
        <View style={styles.nextContainer}>
          <View style={styles.nextMedContainer}>
            <Text>Medication</Text>
            {item.upcomingMedication ? (
              <Text style={styles.upcomingMedicationText}>
                {item.upcomingMedication.time}
              </Text>
            ) : (
              <Text style={styles.noUpcomingMedicationText}>N/A</Text>
            )}
            {item.missedMedicationCount > 0 && (
              <Text style={styles.missedMedication}>
                Missed: {item.missedMedicationCount} doses today
              </Text>
            )}
          </View>
          <View style={styles.nextAppContainer}>
            <Text>Appointment</Text>
            {item.upcomingAppointment ? (
              <Text style={styles.upcomingAppointmentText}>
                {item.upcomingAppointment}
              </Text>
            ) : (
              <Text style={styles.noUpcomingAppointmentText}>N/A</Text>
            )}
          </View>
        </View>
      </View>
      <View style={styles.patientActions}>
        {/*<TouchableOpacity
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
          onPress={() => handleViewDetails(item)} // This now opens the modal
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
        </TouchableOpacity>*/}
      </View>
    </TouchableOpacity>
  );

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
        <Text style={globalStyles.appBarTitle}>Dashboard</Text>
        <TouchableOpacity onPress={() => navigation.navigate("AdminSettings")}>
          <Image source={headerImage} style={globalStyles.profileIcon} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        {/* List of Patients Being Monitored */}
        <Text style={styles.sectionTitle}>Patients List</Text>
        {patientList.length > 0 ? (
          <FlatList
            data={patientList}
            renderItem={renderPatientItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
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
            autoCapitalize="none"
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
            scrollEnabled={false}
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

      {/* Patient Details Modal */}
      <Modal
        animationType="fade" // Changed to fade for a smoother appearance
        transparent={true}
        visible={isPatientDetailsModalVisible}
        onRequestClose={() => setIsPatientDetailsModalVisible(false)}
      >
        <View style={styles.modalCenteredView}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Patient Details</Text>
            {selectedPatientDetails && (
              <ScrollView style={styles.modalContent}>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Nickname:</Text>{" "}
                  {selectedPatientDetails.nickname}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Email:</Text>{" "}
                  {selectedPatientDetails.email}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Phone Number:</Text>{" "}
                  {selectedPatientDetails.phoneNumber}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>IC Number:</Text>{" "}
                  {selectedPatientDetails.icNumber}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Gender:</Text>{" "}
                  {selectedPatientDetails.gender}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Guardian Name:</Text>{" "}
                  {selectedPatientDetails.guardianName}
                </Text>
                <Text style={styles.modalText}>
                  <Text style={styles.modalLabel}>Guardian Phone:</Text>{" "}
                  {selectedPatientDetails.guardianPhone}
                </Text>
              </ScrollView>
            )}
            <TouchableOpacity
              style={[styles.modalButton, styles.buttonClose]}
              onPress={() => setIsPatientDetailsModalVisible(false)}
            >
              <Text style={styles.textStyle}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default AdminPage;

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "white",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.PRIMARY,
    marginBottom: 10,
    marginTop: 15,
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
    width: 90,
    height: 90,
    borderRadius: 22,
    marginRight: 19,
    backgroundColor: "#E0EAE4",
    resizeMode: "cover",
  },
  patientInfo: {
    flex: 1,
    justifyContent: "center",
  },
  patientName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  patientAge: {
    fontSize: 14,
    color: "#555",
    marginBottom: 5,
  },
  nextContainer: {
    flexDirection: "row",
    gap: 10,
  },
  nextMedContainer: {
    gap: 6,
    borderLeftWidth: 2,
    borderLeftColor: "#00723d",
    paddingLeft: 4,
  },

  upcomingMedicationText: {
    fontSize: 14,
    color: "#545454",
    marginBottom: 5,
  },
  noUpcomingMedicationText: {
    fontSize: 14,
    color: "#888",
    fontStyle: "italic",
  },
  missedMedication: {
    fontSize: 14,
    color: "#FF5252",
    fontWeight: "600",
    marginBottom: 5,
  },
  nextAppContainer: {
    gap: 6,
    borderLeftWidth: 2,
    borderLeftColor: "#00723d",
    paddingLeft: 4,
  },
  upcomingAppointmentText: {
    fontSize: 14,
    color: "#545454",
  },
  noUpcomingAppointmentText: {
    fontSize: 14,
    color: "#888",
    fontStyle: "italic",
    marginBottom: 5,
  },
  patientActions: {
    flexDirection: "column",
    gap: 8,
    marginLeft: 10,
  },
  actionButton: {
    backgroundColor: Colors.PRIMARY,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  notificationItem: {
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    shadowColor: "#000",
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
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  input: {
    flex: 1,
    padding: 10,
    backgroundColor: "#F9F9F9",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CCC",
    marginRight: 10,
    fontSize: 16,
  },
  addPatientButton: {
    backgroundColor: Colors.PRIMARY,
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
  // Modal styles (reused and modified for consistency)
  modalCenteredView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)", // Dark semi-transparent background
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
    width: "85%", // Make modal slightly wider
    maxHeight: "80%", // Limit height for scrollability
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    color: Colors.PRIMARY,
  },
  modalContent: {
    width: "100%",
    paddingBottom: 20, // Add padding at bottom for scroll view
  },
  modalText: {
    fontSize: 16,
    marginBottom: 10,
    lineHeight: 24, // Improve readability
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
