import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { Picker } from "@react-native-picker/picker"; // Updated import
import { useNavigation, CommonActions } from "@react-navigation/native";
import { firebase, db } from "../firebaseConfig";
import { doc, setDoc } from "firebase/firestore";

const SignUpScreen = () => {
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [caregiverName, setCaregiverName] = useState("");
  const [caregiverPhone, setCaregiverPhone] = useState("");
  const [icNumber, setIcNumber] = useState("");
  const [gender, setGender] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const navigation = useNavigation();

  const validateFields = () => {
    const newErrors = {};
    if (!nickname) {
      newErrors.nickname = "Nickname is required.";
    } else if (nickname.length < 3) {
      newErrors.nickname = "Nickname must be at least 3 characters long.";
    }

    if (!email) {
      newErrors.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Invalid email format.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    } else if (password.length < 6) {
      newErrors.password = "At least 6 characters required.";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Confirm password is required.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    if (!phoneNumber) {
      newErrors.phoneNumber = "Phone number is required.";
    } else if (!/^\d{10,15}$/.test(phoneNumber)) {
      newErrors.phoneNumber = "Enter a valid phone number.";
    }

    if (!caregiverName) {
      newErrors.caregiverName = "Caregiver name is required.";
    }

    if (!caregiverPhone) {
      newErrors.caregiverPhone = "Caregiver phone number is required.";
    } else if (!/^\d{10,15}$/.test(caregiverPhone)) {
      newErrors.caregiverPhone = "Enter a valid phone number.";
    }

    if (!icNumber) {
      newErrors.icNumber = "IC Number is required.";
    } else if (!/^\d{12}$/.test(icNumber)) {
      newErrors.icNumber = "IC Number must be 12 digits.";
    }

    if (!gender) {
      newErrors.gender = "Gender is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignUp = async () => {
    if (!validateFields()) return;

    try {
      const userCredential = await firebase
        .auth()
        .createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        nickname,
        email,
        phoneNumber,
        caregiverName,
        caregiverPhone,
        icNumber,
        gender,
        role: "Patient", // Add role for easier identification
        createdAt: new Date(),
      });

      alert("Account created successfully!");
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "Tabs" }],
        })
      );
    } catch (error) {
      let errorMessage = "Failed to create account.";

      if (error.code === "auth/email-already-in-use") {
        errorMessage = "Email is already in use.";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Invalid email address.";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Weak password, use at least 6 characters.";
      }
      alert(error.message);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>Create Your Account</Text>

        {/* User Information Section */}
        <Text style={styles.sectionTitle}>👤 Personal Information</Text>

        <Text style={styles.label}>Nick Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter Your Nickname"
          value={nickname}
          onChangeText={setNickname}
          autoCapitalize="none"
        />
        {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
        />

        {errors.password && (
          <Text style={styles.errorText}>{errors.password}</Text>
        )}

        <Text style={styles.label}>Confirm Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showPassword}
        />
        <TouchableOpacity
          style={styles.showPasswordButton}
          onPress={() => setShowPassword(!showPassword)}
        >
          <Text style={styles.showPasswordText}>
            {showPassword ? "Hide" : "Show"}
          </Text>
        </TouchableOpacity>
        {errors.confirmPassword && (
          <Text style={styles.errorText}>{errors.confirmPassword}</Text>
        )}

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your phone number"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
        />
        {errors.phoneNumber && (
          <Text style={styles.errorText}>{errors.phoneNumber}</Text>
        )}

        <Text style={styles.label}>IC Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your IC number (e.g., 001025011553)"
          value={icNumber}
          onChangeText={setIcNumber}
          keyboardType="numeric"
          maxLength={12}
        />
        {errors.icNumber && (
          <Text style={styles.errorText}>{errors.icNumber}</Text>
        )}

        <Text style={styles.label}>Gender</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={gender}
            onValueChange={(itemValue) => setGender(itemValue)}
            style={styles.picker}
            mode="dropdown"
          >
            <Picker.Item
              label="Select Gender"
              value="placeholder"
              enabled={false}
            />
            <Picker.Item label="Male" value="Male" />
            <Picker.Item label="Female" value="Female" />
          </Picker>
        </View>
        {errors.gender && <Text style={styles.errorText}>{errors.gender}</Text>}

        {/* Caregiver Information Section */}
        <Text style={styles.sectionTitle}>🩺 Caregiver Information</Text>

        <Text style={styles.label}>Caregiver Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter caregiver's name"
          value={caregiverName}
          onChangeText={setCaregiverName}
        />
        {errors.caregiverName && (
          <Text style={styles.errorText}>{errors.caregiverName}</Text>
        )}

        <Text style={styles.label}>Caregiver Phone Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter caregiver's phone number"
          value={caregiverPhone}
          onChangeText={setCaregiverPhone}
          keyboardType="phone-pad"
        />
        {errors.caregiverPhone && (
          <Text style={styles.errorText}>{errors.caregiverPhone}</Text>
        )}

        {/* Sign Up Button */}
        <TouchableOpacity style={styles.button} onPress={handleSignUp}>
          <Text style={styles.buttonText}>Sign Up</Text>
        </TouchableOpacity>

        {/* Sign In Link */}
        <TouchableOpacity onPress={() => navigation.navigate("SignIn")}>
          <Text style={styles.linkText}>Already have an account? Sign In</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default SignUpScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FC",
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2E7D32",
    marginTop: 20,
    marginBottom: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    alignSelf: "flex-start",
    color: "#444",
    marginBottom: 5,
  },
  input: {
    width: "100%",
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    fontSize: 16,
  },
  pickerContainer: {
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  picker: {
    width: "100%",
  },
  button: {
    backgroundColor: "#64C23D",
    padding: 15,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginTop: 20,
  },
  buttonText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  linkText: {
    color: "#64C23D",
    fontSize: 16,
    marginTop: 10,
  },
  errorText: {
    color: "#FF5252",
    fontSize: 14,
    marginBottom: 10,
    alignSelf: "flex-start",
  },
});
