import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator, // Import ActivityIndicator
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { useNavigation, CommonActions } from "@react-navigation/native";
import { firebase, db } from "../firebaseConfig";
import { doc, setDoc } from "firebase/firestore";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import Entypo from "@expo/vector-icons/Entypo";

const frontImage = require("../assets/signup-image.png");

const SignUpScreen = () => {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [icNumber, setIcNumber] = useState("");
  const [caregiverName, setCaregiverName] = useState("");
  const [caregiverPhone, setCaregiverPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [gender, setGender] = useState("");
  const [showPassword, setShowPassword] = useState(false); // State to toggle password visibility
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false); // General loading for sign-up process
  const [isCheckingEmail, setIsCheckingEmail] = useState(false); // Specific loading for email check

  const navigation = useNavigation();

  const toggleShowPassword = () => {
    setShowPassword(!showPassword);
  };

  const validateFields = () => {
    const newErrors = {};
    // Validation logic based on the current step
    if (step === 0) {
      if (!role) {
        newErrors.role = "Role selection is required.";
      }
    } else if (step === 1) {
      if (!email) {
        newErrors.email = "Email is required.";
      } else if (!/\S+@\S+\.\S+/.test(email)) {
        newErrors.email = "Invalid email format.";
      }
    } else if (step === 2) {
      if (!nickname) {
        newErrors.nickname = "Nickname is required.";
      } else if (nickname.length < 3) {
        newErrors.nickname = "Nickname must be at least 3 characters long.";
      }
      if (!gender) {
        newErrors.gender = "Gender is required.";
      }
    } else if (step === 3) {
      if (!phoneNumber) {
        newErrors.phoneNumber = "Phone number is required.";
      } else if (!/^\d{10,15}$/.test(phoneNumber)) {
        newErrors.phoneNumber = "Enter a valid phone number.";
      }
      if (!icNumber) {
        newErrors.icNumber = "IC Number is required.";
      } else if (!/^\d{12}$/.test(icNumber)) {
        newErrors.icNumber = "IC Number must be 12 digits.";
      }
    } else if (step === 4 && role === "patient") {
      // Only validate caregiver info for patients
      if (!caregiverName) {
        newErrors.caregiverName = "Caregiver name is required.";
      }
      if (!caregiverPhone) {
        newErrors.caregiverPhone = "Caregiver phone number is required.";
      } else if (!/^\d{10,15}$/.test(caregiverPhone)) {
        newErrors.caregiverPhone = "Enter a valid phone number.";
      }
    } else if (step === 5) {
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
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = async () => {
    const isValid = validateFields();
    if (!isValid) return;

    // STEP 1: Email check
    if (step === 1) {
      setIsCheckingEmail(true);
      setErrors({});

      try {
        const signInMethods = await firebase
          .auth()
          .fetchSignInMethodsForEmail(email);

        if (signInMethods && signInMethods.length > 0) {
          setErrors({ email: "This email is already registered." });
          return; // Stop here!
        }

        // Only proceed if the email is NOT registered
        setStep(2); // Go to next step explicitly
      } catch (error) {
        console.error("Error checking email existence:", error);
        setErrors({ email: "Error checking email. Please try again." });
      } finally {
        setIsCheckingEmail(false);
      }

      return; // Stop function here so it doesn’t fall through
    }

    // STEP 3: Custom skip for caregiver
    if (step === 3 && role === "caregiver") {
      setStep(step + 2);
      return;
    }

    // All other cases
    setStep(step + 1);
  };

  const handlePrevious = () => {
    // If going back from step 5, check if we skipped step 4
    if (step === 5 && role === "caregiver") {
      setStep(step - 2); // Go back to step 3 (IC/Phone)
    } else {
      setStep(step - 1);
    }
  };

  const handleSignUp = async () => {
    if (!validateFields()) return;

    setIsLoading(true); // Set general loading to true

    try {
      const userCredential = await firebase
        .auth()
        .createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;

      // Determine the collection based on the role
      const collectionName = role === "caregiver" ? "caregivers" : "users";

      // Prepare data for Firestore, exclude caregiver details if role is caregiver
      const userData = {
        nickname,
        email,
        phoneNumber,
        icNumber,
        gender,
        role,
        createdAt: new Date(),
      };

      if (role === "patient") {
        userData.caregiverName = caregiverName;
        userData.caregiverPhone = caregiverPhone;
      }

      await setDoc(doc(db, collectionName, user.uid), userData);

      // Reset the navigation stack and navigate to the appropriate dashboard
      if (role === "caregiver") {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: "AdminDashboard" }],
          })
        );
      } else {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: "Tabs" }],
          })
        );
      }
    } catch (error) {
      let errorMessage = "Failed to create account.";
      if (error.code === "auth/email-already-in-use") {
        errorMessage = "Email is already in use.";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Invalid email address.";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Weak password, use at least 6 characters.";
      }
      alert(errorMessage);
    } finally {
      setIsLoading(false); // Set loading to false when sign-up finishes
    }
  };

  const isButtonDisabled = isLoading || isCheckingEmail;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.backButton}
        disabled={isButtonDisabled} // Disable back button during loading/checking
      >
        <FontAwesome5 name="arrow-left" size={30} color="#c3fad9" />
      </TouchableOpacity>
      <Text style={styles.title}>Create an account</Text>
      <View style={styles.signinContainer}>
        <Text style={[styles.accountText, { marginRight: 5 }]}>
          Already have an account?
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("Signin")}
          disabled={isButtonDisabled} // Disable sign-in link during loading/checking
        >
          <Text style={styles.signinLinkText}>Sign In</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.inputContainer}>
        {step === 0 && (
          <>
            <Text style={styles.label}>Are you a Patient or Caregiver?</Text>
            <View style={styles.radioContainer}>
              <TouchableOpacity
                onPress={() => setRole("patient")}
                style={
                  role === "patient"
                    ? styles.selectedRoleButton
                    : styles.roleButton
                }
                disabled={isButtonDisabled} // Disable role buttons during loading/checking
              >
                <Text
                  style={role === "patient" ? styles.selectedRole : styles.role}
                >
                  Patient
                </Text>
                {role === "patient" && (
                  <Entypo name="check" size={24} color="white" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setRole("caregiver")}
                style={
                  role === "caregiver"
                    ? styles.selectedRoleButton
                    : styles.roleButton
                }
                disabled={isButtonDisabled} // Disable role buttons during loading/checking
              >
                <Text
                  style={
                    role === "caregiver" ? styles.selectedRole : styles.role
                  }
                >
                  Caregiver
                </Text>
                {role === "caregiver" && (
                  <Entypo name="check" size={24} color="white" />
                )}
              </TouchableOpacity>
            </View>

            {errors.role && (
              <Text style={styles.roleErrorText}>{errors.role}</Text>
            )}
            <TouchableOpacity
              style={styles.button}
              onPress={handleNext}
              disabled={isButtonDisabled} // Disable button during loading/checking
            >
              <Text style={styles.buttonText}>Next</Text>
            </TouchableOpacity>
            <Image
              source={frontImage}
              style={styles.image}
              resizeMode="contain"
            />
          </>
        )}

        {step === 1 && (
          <>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor="#00723d"
              editable={!isButtonDisabled} // Disable input during loading/checking
            />
            {errors.email && (
              <Text style={styles.errorText}>{errors.email}</Text>
            )}
            <TouchableOpacity
              style={styles.previousButton}
              onPress={handlePrevious}
              disabled={isButtonDisabled} // Disable button during loading/checking
            >
              <Text style={styles.previousButtonText}>Previous</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={handleNext}
              disabled={isButtonDisabled} // Disable button during loading/checking
            >
              {isCheckingEmail ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.buttonText}>Next</Text>
              )}
            </TouchableOpacity>
            <Image
              source={frontImage}
              style={styles.image}
              resizeMode="contain"
            />
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.label}>Nickname</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your nickname"
              value={nickname}
              onChangeText={setNickname}
              placeholderTextColor="#00723d"
              editable={!isButtonDisabled} // Disable input during loading/checking
            />
            {errors.nickname && (
              <Text style={styles.errorText}>{errors.nickname}</Text>
            )}
            <Text style={styles.label}>Gender</Text>
            <Picker
              selectedValue={gender}
              onValueChange={(itemValue) => setGender(itemValue)}
              style={[styles.picker, { color: "#00723d" }]}
              enabled={!isButtonDisabled} // Disable picker during loading/checking
            >
              <Picker.Item label="Select Gender" value="" />
              <Picker.Item label="Male" value="Male" />
              <Picker.Item label="Female" value="Female" />
            </Picker>
            {errors.gender && (
              <Text style={styles.errorText}>{errors.gender}</Text>
            )}
            <TouchableOpacity
              style={styles.previousButton}
              onPress={handlePrevious}
              disabled={isButtonDisabled} // Disable button during loading/checking
            >
              <Text style={styles.previousButtonText}>Previous</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={handleNext}
              disabled={isButtonDisabled} // Disable button during loading/checking
            >
              <Text style={styles.buttonText}>Next</Text>
            </TouchableOpacity>
            <Image
              source={frontImage}
              style={styles.image}
              resizeMode="contain"
            />
          </>
        )}

        {step === 3 && (
          <>
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your phone number"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholderTextColor="#00723d"
              editable={!isButtonDisabled} // Disable input during loading/checking
            />
            {errors.phoneNumber && (
              <Text style={styles.errorText}>{errors.phoneNumber}</Text>
            )}
            <Text style={styles.label}>IC Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your IC number (12 digits)"
              value={icNumber}
              onChangeText={setIcNumber}
              keyboardType="numeric"
              maxLength={12}
              placeholderTextColor="#00723d"
              editable={!isButtonDisabled} // Disable input during loading/checking
            />
            {errors.icNumber && (
              <Text style={styles.errorText}>{errors.icNumber}</Text>
            )}
            <TouchableOpacity
              style={styles.previousButton}
              onPress={handlePrevious}
              disabled={isButtonDisabled} // Disable button during loading/checking
            >
              <Text style={styles.previousButtonText}>Previous</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={handleNext}
              disabled={isButtonDisabled} // Disable button during loading/checking
            >
              <Text style={styles.buttonText}>Next</Text>
            </TouchableOpacity>
            <Image
              source={frontImage}
              style={styles.image}
              resizeMode="contain"
            />
          </>
        )}

        {step === 4 &&
          role === "patient" && ( // Only render if step is 4 AND role is patient
            <>
              <Text style={styles.label}>Guardian's Nickname</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter guardian's nickname"
                value={caregiverName}
                onChangeText={setCaregiverName}
                placeholderTextColor="#00723d"
                editable={!isButtonDisabled} // Disable input during loading/checking
              />
              {errors.caregiverName && (
                <Text style={styles.errorText}>{errors.caregiverName}</Text>
              )}
              <Text style={styles.label}>Guardian's Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter guardian's phone number"
                value={caregiverPhone}
                onChangeText={setCaregiverPhone}
                keyboardType="phone-pad"
                placeholderTextColor="#00723d"
                editable={!isButtonDisabled} // Disable input during loading/checking
              />
              {errors.caregiverPhone && (
                <Text style={styles.errorText}>{errors.caregiverPhone}</Text>
              )}
              <TouchableOpacity
                style={styles.previousButton}
                onPress={handlePrevious}
                disabled={isButtonDisabled} // Disable button during loading/checking
              >
                <Text style={styles.previousButtonText}>Previous</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.button}
                onPress={handleNext}
                disabled={isButtonDisabled} // Disable button during loading/checking
              >
                <Text style={styles.buttonText}>Next</Text>
              </TouchableOpacity>
              <Image
                source={frontImage}
                style={styles.image}
                resizeMode="contain"
              />
            </>
          )}

        {step === 5 && (
          <>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput} // Use a specific style for password input
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholderTextColor="#00723d"
                editable={!isButtonDisabled}
              />
              <TouchableOpacity
                onPress={toggleShowPassword}
                style={styles.eyeIcon}
                disabled={isButtonDisabled}
              >
                <FontAwesome5
                  name={showPassword ? "eye" : "eye-slash"}
                  size={20}
                  color="#00723d"
                />
              </TouchableOpacity>
            </View>
            {errors.password && (
              <Text style={styles.errorText}>{errors.password}</Text>
            )}

            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput} // Use a specific style for password input
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                placeholderTextColor="#00723d"
                editable={!isButtonDisabled}
              />
              <TouchableOpacity
                onPress={toggleShowPassword}
                style={styles.eyeIcon}
                disabled={isButtonDisabled}
              >
                <FontAwesome5
                  name={showPassword ? "eye" : "eye-slash"}
                  size={20}
                  color="#00723d"
                />
              </TouchableOpacity>
            </View>
            {errors.confirmPassword && (
              <Text style={styles.errorText}>{errors.confirmPassword}</Text>
            )}

            <TouchableOpacity
              style={styles.previousButton}
              onPress={handlePrevious}
              disabled={isButtonDisabled}
            >
              <Text style={styles.previousButtonText}>Previous</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={handleSignUp}
              disabled={isButtonDisabled}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.buttonText}>Finish Sign Up</Text>
              )}
            </TouchableOpacity>
            <Image
              source={frontImage}
              style={styles.image}
              resizeMode="contain"
            />
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

export default SignUpScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#00723d",
    paddingTop: 80,
    justifyContent: "space-between",
    width: "100%",
  },
  backButton: {
    marginLeft: 20,
    marginTop: -20,
  },
  title: {
    fontSize: 45,
    fontWeight: "bold",
    color: "#fff",
    marginLeft: 41,
    marginRight: 20,
  },
  textContainer: {
    position: "absolute",
    top: 100,
    left: 40,
    alignItems: "flex-start",
    zIndex: 1,
    marginLeft: 41,
  },
  accountText: {
    fontSize: 20,
    color: "#FFFFFF",
    fontWeight: "300",
  },
  signinContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 1,
    marginLeft: 41,
    marginBottom: 29,
  },
  signinLinkText: {
    fontSize: 20,
    color: "#c3fad9",
    textDecorationLine: "underline",
    fontWeight: "bold",
  },
  inputContainer: {
    backgroundColor: "white",
    borderTopRightRadius: 39,
    borderTopLeftRadius: 39,
    paddingTop: 51,
    paddingHorizontal: 40,
    height: "73%",
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    alignSelf: "flex-start",
    color: "#00723d",
    marginBottom: 10,
  },
  radioContainer: {
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 40,
    gap: 10,
  },
  roleButton: {
    backgroundColor: "#00a85a",
    width: "100%",
    padding: 20,
    height: 60,
    borderRadius: 19,
    justifyContent: "space-between",
    display: "flex",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  selectedRoleButton: {
    backgroundColor: "#00a85a",
    width: "100%",
    padding: 20,
    height: 60,
    borderRadius: 19,
    justifyContent: "space-between",
    display: "flex",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  role: {
    fontSize: 16,
    color: "#fff",
  },
  selectedRole: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "bold",
  },
  input: {
    width: "100%",
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 19,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#00723d",
    height: 60,
    fontSize: 15,
    color: "#00723d",
  },
  // New styles for password input and icon
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 19,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#00723d",
    height: 60,
  },
  passwordInput: {
    flex: 1, // Allows the TextInput to take up available space
    padding: 15,
    fontSize: 15,
    color: "#00723d",
  },
  eyeIcon: {
    padding: 15,
  },
  previousButton: {
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 19,
    width: "100%",
    alignItems: "center",
    marginBottom: 10,
    height: 60,
    marginTop: 20,
    borderWidth: 4,
    borderColor: "#00723d",
  },
  previousButtonText: {
    color: "#00723d",
    fontSize: 18,
    fontWeight: "bold",
  },
  button: {
    backgroundColor: "#00723d",
    padding: 15,
    borderRadius: 19,
    width: "100%",
    alignItems: "center",
    height: 60,
    zIndex: 1,
    justifyContent: "center", // Center content vertically for spinner
  },
  picker: {
    width: "100%",
  },
  buttonText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  errorText: {
    color: "#FF5252",
    fontSize: 14,
    marginTop: -15,
    marginBottom: 5,
    alignSelf: "flex-start",
  },
  roleErrorText: {
    color: "#FF5252",
    fontSize: 14,
    marginTop: -35,
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  image: {
    height: 382,
    position: "absolute",
    top: 380,
    left: -38,
    zIndex: 0,
  },
});
