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
} from "react-native";
import { auth, db } from "../firebaseConfig"; // Import Firebase
import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
} from "firebase/firestore"; // Firestore functions
import globalStyles from "../StyleFolder/stylesheet";

const SettingsScreen = ({ navigation }) => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [linkedPatients, setLinkedPatients] = useState([]);
  const [caregiverData, setCaregiverData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    gender: "",
  });
  const [isEditing, setIsEditing] = useState(false);

  // Fetch caregiver data and linked patients from Firestore
  useEffect(() => {
    const fetchCaregiverData = async () => {
      try {
        const user = auth.currentUser;
        if (!user) {
          Alert.alert("Error", "User not authenticated.");
          return;
        }

        // Fetch caregiver data
        const caregiverRef = doc(db, "caregivers", user.uid);
        const caregiverDoc = await getDoc(caregiverRef);

        if (caregiverDoc.exists()) {
          setCaregiverData(caregiverDoc.data());
        } else {
          Alert.alert("Error", "Caregiver data not found.");
        }

        // Fetch linked patients - Ensure the correct Firestore path
        const patientsRef = collection(db, "caregivers", user.uid, "patients"); // Check if this exists in Firestore
        const patientsSnapshot = await getDocs(patientsRef);

        const patientsData = patientsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setLinkedPatients(patientsData);
      } catch (error) {
        console.error("Failed to fetch data:", error);
        Alert.alert("Error", "Failed to fetch caregiver or patient data.");
      }
    };

    fetchCaregiverData();
  }, []);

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
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "User not authenticated.");
        return;
      }

      // Update caregiver data in Firestore
      const caregiverRef = doc(db, "caregivers", user.uid);
      await updateDoc(caregiverRef, caregiverData);

      Alert.alert("Success", "Profile updated successfully!");
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to update profile:", error);
      Alert.alert("Error", "Failed to update profile.");
    }
  };

  // Handle removing a linked patient
  const handleRemovePatient = async (patient) => {
    Alert.alert(
      "Remove Patient",
      `Are you sure you want to remove ${patient.nickname} from your linked patients?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          onPress: async () => {
            try {
              const user = auth.currentUser;
              if (!user) {
                Alert.alert("Error", "User not authenticated.");
                return;
              }

              // Remove patient from Firestore
              const patientRef = doc(
                db,
                "caregivers",
                user.uid,
                "patients",
                patient.id
              );
              await deleteDoc(patientRef);

              // Update local state
              setLinkedPatients((prevPatients) =>
                prevPatients.filter((p) => p.id !== patient.id)
              );

              Alert.alert("Success", `${patient.nickname} has been removed.`);
            } catch (error) {
              console.error("Failed to remove patient:", error);
              Alert.alert("Error", "Failed to remove patient.");
            }
          },
        },
      ]
    );
  };

  //patient age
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

  // Handle logging out
  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        onPress: () => {
          // Simulate logging out (e.g., clear user session)
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: "Startup" }],
            })
          ); // Navigate to the startup screen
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
            >
              <Text style={styles.saveButtonText}>Save Changes</Text>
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
                Alert.alert("Change Password", "Change your password.")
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
          />
        </View>

        {/* Manage Linked Patients */}
        <Text style={styles.sectionTitle}>Manage Linked Patients</Text>
        {linkedPatients.map((patient) => (
          <View key={patient.id} style={styles.patientItem}>
            <Text style={styles.patientName}>{patient.nickname}</Text>
            <Text style={styles.patientEmail}>{patient.email}</Text>
            <Text style={styles.patientAge}>
              Age: {calculateAge(patient.icNumber)}
            </Text>
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => handleRemovePatient(patient)}
            >
              <Text style={styles.removeButtonText}>Remove</Text>
            </TouchableOpacity>
          </View>
        ))}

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
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 10,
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
  },
  patientItem: {
    flexDirection: "column", // Changed from "row" to "column" for better layout
    alignItems: "flex-start", // Align text to the left
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },

  patientName: {
    fontSize: 16,
    fontWeight: "bold", // Make the name bold
    color: "#333",
    marginBottom: 5, // Add space below name
  },

  patientEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5, // Space between email and age
  },

  patientAge: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10, // Add spacing before remove button
  },

  removeButton: {
    alignSelf: "flex-end", // Align button to the right
    backgroundColor: "#FF5252",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
  },

  removeButtonText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
  },

  logoutButton: {
    backgroundColor: "#FF5252",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  logoutButtonText: {
    color: "#FFF",
    fontWeight: "bold",
  },
  saveButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  saveButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default SettingsScreen;
