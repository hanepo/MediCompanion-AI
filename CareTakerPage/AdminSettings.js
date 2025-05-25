import React, { useState, useEffect } from "react";
import { CommonActions } from "@react-navigation/native";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  Image,
  TextInput,
  ActivityIndicator, // Added for loading state
} from "react-native";
import { auth, db } from "../firebaseConfig";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query, // Added for querying pending invitations
  where, // Added for querying pending invitations
} from "firebase/firestore";
import globalStyles from "../StyleFolder/stylesheet";

const SettingsScreen = ({ navigation }) => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [patientConnections, setPatientConnections] = useState([]); // Will hold both linked and pending patients
  const [caregiverData, setCaregiverData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    gender: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true); // Added loading state

  // Fetch caregiver data and patient connections from Firestore
  useEffect(() => {
    const fetchCaregiverConnections = async () => {
      setLoading(true);
      try {
        const user = auth.currentUser;
        if (!user) {
          Alert.alert("Error", "User not authenticated.");
          setLoading(false);
          return;
        }

        // 1. Fetch caregiver profile data
        const caregiverRef = doc(db, "caregivers", user.uid);
        const caregiverDoc = await getDoc(caregiverRef);
        if (caregiverDoc.exists()) {
          setCaregiverData(caregiverDoc.data());
        } else {
          // If caregiver data doesn't exist, you might want to create a default or prompt user
          console.warn("Caregiver data not found for current user.");
          setCaregiverData({
            fullName: "N/A",
            email: user.email,
            phoneNumber: "",
            gender: "",
          });
        }

        const connections = [];

        // 2. Fetch actively linked patients
        const linkedPatientsRef = collection(
          db,
          "caregivers",
          user.uid,
          "patients"
        );
        const linkedPatientsSnapshot = await getDocs(linkedPatientsRef);

        const linkedPatientsPromises = linkedPatientsSnapshot.docs.map(
          async (linkDoc) => {
            const patientId = linkDoc.id;
            const patientUserRef = doc(db, "users", patientId);
            const patientUserDoc = await getDoc(patientUserRef);
            if (patientUserDoc.exists()) {
              return {
                id: patientId,
                ...patientUserDoc.data(), // Includes nickname, icNumber, email etc.
                status: "Linked", // Explicitly mark as linked
                linkedAt: linkDoc.data().linkedAt,
              };
            }
            return null;
          }
        );

        const activePatients = (
          await Promise.all(linkedPatientsPromises)
        ).filter(Boolean);
        connections.push(...activePatients);

        // 3. Fetch pending invitations sent by this caregiver
        // We need to query all users' pendingCaregiverInvitations where caregiverId == user.uid
        // This is a collection group query if `pendingCaregiverInvitations` is a subcollection in many `users`
        // If it's a top-level `invitations` collection, adjust the path accordingly.
        // Based on previous code, it's `users/{patientId}/pendingCaregiverInvitations`
        // So, we need to query the `users` collection for the email first, and then check its subcollection.
        // A more efficient way would be to have a 'sentInvitations' collection under the caregiver
        // For simplicity for now, we'll iterate through patients or rely on a global 'invitations' if you had one.
        // Let's assume you'd query the `users` collection using the email from your `newPatientEmail` state,
        // or a dedicated `caregivers/{caregiverId}/sentInvitations` collection.
        // For this example, we'll demonstrate how to find pending invitations if you stored them
        // in a dedicated top-level `invitations` collection where `caregiverId` is a field.

        // If you were storing sent invitations under the caregiver's profile
        const sentInvitationsRef = collection(
          db,
          "caregivers",
          user.uid,
          "sentInvitations"
        );
        const qSentInvitations = query(
          sentInvitationsRef,
          where("status", "==", "pending")
        );
        const sentInvitationsSnapshot = await getDocs(qSentInvitations);

        const pendingInvitationsPromises = sentInvitationsSnapshot.docs.map(
          async (inviteDoc) => {
            const inviteData = inviteDoc.data();
            const patientUserRef = doc(db, "users", inviteData.patientId); // Assuming patientId is stored in invitation
            const patientUserDoc = await getDoc(patientUserRef);

            if (patientUserDoc.exists()) {
              return {
                id: inviteData.patientId, // Use patient's UID as ID for consistency
                ...patientUserDoc.data(), // Get patient's nickname, email etc.
                status: "Pending", // Mark as pending
                sentAt: inviteData.sentAt,
                invitationDocId: inviteDoc.id, // Keep original invitation doc ID for potential actions
              };
            }
            return null;
          }
        );

        const pendingPatients = (
          await Promise.all(pendingInvitationsPromises)
        ).filter(Boolean);
        connections.push(...pendingPatients);

        // Sort connections: Linked first, then Pending, maybe by name
        connections.sort((a, b) => {
          if (a.status === "Linked" && b.status === "Pending") return -1;
          if (a.status === "Pending" && b.status === "Linked") return 1;
          return (a.nickname || a.email).localeCompare(b.nickname || b.email);
        });

        setPatientConnections(connections);
        setLoading(false);
      } catch (error) {
        console.error(
          "Failed to fetch caregiver data or patient connections:",
          error
        );
        Alert.alert(
          "Error",
          "Failed to load caregiver or patient data. " + error.message
        );
        setLoading(false);
      }
    };

    fetchCaregiverConnections();
  }, []); // Empty dependency array means it runs once on mount

  // Handle toggling notification preferences
  const toggleNotifications = () => {
    setNotificationsEnabled((previousState) => !previousState);
  };

  // Handle editing caregiver profile
  const handleEditProfile = () => {
    setIsEditing(true);
  };

  // Handle saving caregiver profile changes
  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "User not authenticated.");
        setLoading(false);
        return;
      }

      const caregiverRef = doc(db, "caregivers", user.uid);
      await updateDoc(caregiverRef, caregiverData);

      Alert.alert("Success", "Profile updated successfully!");
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to update profile:", error);
      Alert.alert("Error", "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  // Handle removing a linked patient (only for 'Linked' patients)
  const handleRemoveLinkedPatient = async (patient) => {
    Alert.alert(
      "Remove Patient",
      `Are you sure you want to remove ${patient.nickname} from your linked patients? This will also remove you as their caregiver.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          onPress: async () => {
            setLoading(true);
            try {
              const user = auth.currentUser;
              if (!user) {
                Alert.alert("Error", "User not authenticated.");
                setLoading(false);
                return;
              }

              const batch = writeBatch(db); // Use a batch for atomic removal

              // 1. Remove patient from caregiver's linked list
              const caregiverPatientRef = doc(
                db,
                "caregivers",
                user.uid,
                "patients",
                patient.id
              );
              batch.delete(caregiverPatientRef);

              // 2. Remove caregiver from patient's caregiver list
              const patientCaregiverRef = doc(
                db,
                "users",
                patient.id,
                "caregivers",
                user.uid
              );
              batch.delete(patientCaregiverRef);

              await batch.commit();

              // Update local state by refetching or filtering
              setPatientConnections((prevConnections) =>
                prevConnections.filter(
                  (p) => p.id !== patient.id || p.status === "Pending"
                )
              );
              Alert.alert("Success", `${patient.nickname} has been unlinked.`);
            } catch (error) {
              console.error("Failed to remove patient:", error);
              Alert.alert(
                "Error",
                "Failed to remove patient: " + error.message
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // Handle withdrawing a pending invitation
  const handleWithdrawInvitation = async (patient) => {
    Alert.alert(
      "Withdraw Invitation",
      `Are you sure you want to withdraw the invitation sent to ${patient.nickname}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Withdraw",
          onPress: async () => {
            setLoading(true);
            try {
              const user = auth.currentUser;
              if (!user) {
                Alert.alert("Error", "User not authenticated.");
                setLoading(false);
                return;
              }

              // Delete the invitation document from the patient's pending invitations
              const patientInvitationRef = doc(
                db,
                "users",
                patient.id, // patient.id is the UID of the invited patient
                "pendingCaregiverInvitations",
                patient.invitationDocId // This is the ID of the invitation document itself
              );
              await deleteDoc(patientInvitationRef);

              // Also delete from caregiver's sent invitations if you implement that collection
              // For now, let's assume `pendingCaregiverInvitations` is the primary record.
              const caregiverSentInvitationRef = doc(
                db,
                "caregivers",
                user.uid,
                "sentInvitations",
                patient.invitationDocId
              );
              await deleteDoc(caregiverSentInvitationRef).catch((e) =>
                console.warn(
                  "Could not delete from caregiver's sentInvitations, it might not exist:",
                  e
                )
              );

              // Update local state
              setPatientConnections((prevConnections) =>
                prevConnections.filter(
                  (p) => p.id !== patient.id || p.status === "Linked"
                )
              );
              Alert.alert(
                "Success",
                `Invitation to ${patient.nickname} has been withdrawn.`
              );
            } catch (error) {
              console.error("Failed to withdraw invitation:", error);
              Alert.alert(
                "Error",
                "Failed to withdraw invitation: " + error.message
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  //patient age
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

  // Handle logging out
  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        onPress: async () => {
          try {
            await auth.signOut(); // Firebase logout
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: "Startup" }],
              })
            );
          } catch (error) {
            console.error("Error signing out:", error);
            Alert.alert("Logout Error", "Failed to log out. Please try again.");
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#F5F8FC" }}>
      {/* App Bar */}
      <View style={globalStyles.appBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Image
            source={require("../assets/back.png")}
            style={globalStyles.profileIcon}
          />
        </TouchableOpacity>
        <Text style={globalStyles.appBarTitle}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Profile & Account Settings */}
        <Text style={styles.sectionTitle}>Profile & Account Settings</Text>
        {isEditing ? (
          <>
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              value={caregiverData.fullName}
              onChangeText={(text) =>
                setCaregiverData({ ...caregiverData, fullName: text })
              }
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={caregiverData.email}
              onChangeText={(text) =>
                setCaregiverData({ ...caregiverData, email: text })
              }
              keyboardType="email-address"
              editable={false} // Email typically not editable
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              value={caregiverData.phoneNumber}
              onChangeText={(text) =>
                setCaregiverData({ ...caregiverData, phoneNumber: text })
              }
              keyboardType="phone-pad"
            />
            <TextInput
              style={styles.input}
              placeholder="Gender"
              value={caregiverData.gender}
              onChangeText={(text) =>
                setCaregiverData({ ...caregiverData, gender: text })
              }
            />
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSaveProfile}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.saveButtonText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleEditProfile}
            >
              <Text style={styles.settingText}>Edit Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() =>
                Alert.alert(
                  "Change Password",
                  "Functionality to change your password will be implemented here."
                )
              }
            >
              <Text style={styles.settingText}>Change Password</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Notification Preferences */}
        <Text style={styles.sectionTitle}>Notification Preferences</Text>
        <View style={styles.settingItem}>
          <Text style={styles.settingText}>Enable Notifications</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={toggleNotifications}
            trackColor={{ false: "#767577", true: "#64C23D" }}
            thumbColor={notificationsEnabled ? "#FFF" : "#f4f3f4"}
            ios_backgroundColor="#3e3e3e"
          />
        </View>

        {/* Manage Linked Patients */}
        <Text style={styles.sectionTitle}>Manage Patient Connections</Text>
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#2E7D32"
            style={styles.loadingIndicator}
          />
        ) : patientConnections.length === 0 ? (
          <Text style={styles.noPatientsText}>
            No active or pending patient connections.
          </Text>
        ) : (
          patientConnections.map((patient) => (
            <View key={patient.id} style={styles.patientConnectionItem}>
              <View style={styles.patientInfo}>
                <Text style={styles.patientName}>
                  {patient.nickname || patient.email || "Unknown Patient"}
                </Text>
                <Text style={styles.patientDetail}>{patient.email}</Text>
                {patient.icNumber && (
                  <Text style={styles.patientDetail}>
                    Age: {calculateAge(patient.icNumber)}
                  </Text>
                )}
                <Text
                  style={[
                    styles.connectionStatus,
                    patient.status === "Linked"
                      ? styles.statusLinked
                      : styles.statusPending,
                  ]}
                >
                  Status: {patient.status}
                </Text>
              </View>
              <View style={styles.connectionActions}>
                {patient.status === "Linked" ? (
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveLinkedPatient(patient)}
                    disabled={loading}
                  >
                    <Text style={styles.removeButtonText}>Unlink</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.withdrawButton}
                    onPress={() => handleWithdrawInvitation(patient)}
                    disabled={loading}
                  >
                    <Text style={styles.withdrawButtonText}>Withdraw</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}

        {/* Logout */}
        <Text style={styles.sectionTitle}>Account</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 50, // Add extra padding at the bottom for scroll
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 10,
    marginTop: 20, // Added margin for better separation
  },
  settingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  settingText: {
    fontSize: 16,
    color: "#333",
  },
  input: {
    width: "100%",
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  saveButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
    marginTop: 5,
  },
  saveButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  // --- Patient Connection Styles ---
  patientConnectionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  patientInfo: {
    flex: 1, // Take up available space
  },
  patientName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  patientDetail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  connectionStatus: {
    fontSize: 13,
    fontWeight: "bold",
    marginTop: 5,
  },
  statusLinked: {
    color: "#2E7D32", // Green for linked
  },
  statusPending: {
    color: "#FF9800", // Orange for pending
  },
  connectionActions: {
    flexDirection: "column", // Buttons stack vertically
    marginLeft: 10,
  },
  removeButton: {
    backgroundColor: "#FF5252", // Red for unlink
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  removeButtonText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  withdrawButton: {
    backgroundColor: "#FF9800", // Orange for withdraw
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  withdrawButtonText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  noPatientsText: {
    textAlign: "center",
    color: "#888",
    fontSize: 15,
    marginTop: 10,
    marginBottom: 20,
    fontStyle: "italic",
  },
  loadingIndicator: {
    marginTop: 20,
    marginBottom: 20,
  },
  // --- End Patient Connection Styles ---

  logoutButton: {
    backgroundColor: "#FF5252",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20, // Add margin above logout button
  },
  logoutButtonText: {
    color: "#FFF",
    fontWeight: "bold",
  },
});

export default SettingsScreen;
