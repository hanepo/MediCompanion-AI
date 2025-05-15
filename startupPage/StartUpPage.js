import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
} from "react-native";

const StartupScreen = ({ navigation }) => {
  const [isRoleModalVisible, setIsRoleModalVisible] = useState(false);

  // Handle role selection
  const handleRoleSelection = (role) => {
    setIsRoleModalVisible(false); // Close the modal
    if (role === "caregiver") {
      navigation.navigate("CareGiverSignup", { role: "caregiver" }); // Pass role to Signup screen
    } else if (role === "patient") {
      navigation.navigate("Signup", { role: "patient" }); // Pass role to Signup screen
    }
  };

  return (
    <View style={styles.container}>
      <Image
        source={require("../assets/dependability.png")} // Replace with your app logo
        style={styles.logo}
      />
      <Text style={styles.title}>Welcome to Dependability</Text>
      <Text style={styles.subtitle}>Your Personal Health Companion</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate("Signin")}
      >
        <Text style={styles.buttonText}>Sign In</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.signUpButton]}
        onPress={() => setIsRoleModalVisible(true)} // Open role selection modal
      >
        <Text style={[styles.buttonText, styles.signUpButtonText]}>
          Sign Up
        </Text>
      </TouchableOpacity>

      {/* Role Selection Modal */}
      <Modal
        visible={isRoleModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsRoleModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Are you a Caregiver or Patient?
            </Text>
            <TouchableOpacity
              style={styles.roleButton}
              onPress={() => handleRoleSelection("caregiver")}
            >
              <Text style={styles.roleButtonText}>Caregiver</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.roleButton}
              onPress={() => handleRoleSelection("patient")}
            >
              <Text style={styles.roleButtonText}>Patient</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setIsRoleModalVisible(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F8FC",
    padding: 20,
  },
  logo: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#555",
    marginBottom: 40,
  },
  button: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginBottom: 10,
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  signUpButton: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#64C23D",
  },
  signUpButtonText: {
    color: "#64C23D",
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
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 20,
  },
  roleButton: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginBottom: 10,
  },
  roleButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  cancelButton: {
    backgroundColor: "#FF5252",
    padding: 15,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default StartupScreen;
