import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  TextInput,
  Alert,
} from "react-native";
import { auth, db } from "../firebaseConfig"; // Firebase import
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { CommonActions } from "@react-navigation/native";

const UserProfileScreen = ({ navigation }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [userInfo, setUserInfo] = useState({
    nickname: "",
    email: "",
    phoneNumber: "",
    caregiverName: "",
    caregiverPhone: "",
    icNumber: "",
    gender: "",
    profilePicture: null,
  });

  useEffect(() => {
    const fetchUserData = async () => {
      const user = auth.currentUser;
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          setUserInfo(userDoc.data()); // Load user data from Firestore
        }
      }
    };
    fetchUserData();
  }, []);

  const handleSave = async () => {
    const user = auth.currentUser;
    if (user) {
      try {
        await updateDoc(doc(db, "users", user.uid), userInfo);
        Alert.alert("Success", "Profile updated successfully!");
        setIsEditing(false);
      } catch (error) {
        Alert.alert("Error", "Failed to update profile.");
      }
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        onPress: () => {
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: "Startup" }],
            })
          );
        },
      },
    ]);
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.profilePictureContainer}>
        <Image
          source={
            userInfo.profilePicture
              ? { uri: userInfo.profilePicture }
              : require("../assets/user.png")
          }
          style={styles.profilePicture}
        />
        {isEditing && (
          <TouchableOpacity style={styles.editPictureButton}>
            <Text style={styles.editPictureButtonText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.sectionTitle}>User Information</Text>
      <View style={styles.section}>
        <TextInput
          style={styles.input}
          placeholder="Nickname"
          value={userInfo.nickname}
          onChangeText={(text) => setUserInfo({ ...userInfo, nickname: text })}
          editable={isEditing}
        />
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={userInfo.email}
          editable={false}
        />
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          value={userInfo.phoneNumber}
          onChangeText={(text) =>
            setUserInfo({ ...userInfo, phoneNumber: text })
          }
          editable={isEditing}
        />
        <TextInput
          style={styles.input}
          placeholder="IC Number"
          value={userInfo.icNumber}
          editable={false}
        />
        <TextInput
          style={styles.input}
          placeholder="Gender"
          value={userInfo.gender}
          editable={false}
        />
      </View>

      <Text style={styles.sectionTitle}>Caregiver Details</Text>
      <View style={styles.section}>
        <TextInput
          style={styles.input}
          placeholder="Caregiver Name"
          value={userInfo.caregiverName}
          onChangeText={(text) =>
            setUserInfo({ ...userInfo, caregiverName: text })
          }
          editable={isEditing}
        />
        <TextInput
          style={styles.input}
          placeholder="Caregiver Phone"
          value={userInfo.caregiverPhone}
          onChangeText={(text) =>
            setUserInfo({ ...userInfo, caregiverPhone: text })
          }
          editable={isEditing}
        />
      </View>

      <TouchableOpacity
        style={styles.editSaveButton}
        onPress={() => (isEditing ? handleSave() : setIsEditing(true))}
      >
        <Text style={styles.editSaveButtonText}>
          {isEditing ? "Save" : "Edit"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  profilePictureContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  profilePicture: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  editPictureButton: {
    marginTop: 10,
    padding: 5,
    backgroundColor: "#64C23D",
    borderRadius: 5,
  },
  editPictureButtonText: {
    color: "#FFF",
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 10,
  },
  section: {
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0EAE4",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    backgroundColor: "#FFF",
  },
  emergencyButton: {
    backgroundColor: "#FF5252",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  emergencyButtonText: {
    color: "#FFF",
    fontWeight: "bold",
  },
  editSaveButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  editSaveButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  logoutButton: {
    backgroundColor: "#FF5252",
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    alignItems: "center",
  },
  logoutButtonText: {
    color: "#FFF",
    fontWeight: "bold",
  },
});

export default UserProfileScreen;
