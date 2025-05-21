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
  Dimensions,
  ActivityIndicator, // Import ActivityIndicator for loading spinner
} from "react-native";
import { useNavigation, CommonActions } from "@react-navigation/native";
import { firebase, db } from "../firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";

const backImage = require("../assets/signin-image.png");
const screenHeight = Dimensions.get("window").height;

const SignInScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false); // State for loading
  const [showPassword, setShowPassword] = useState(false); // State to toggle password visibility

  const navigation = useNavigation();

  const toggleShowPassword = () => {
    setShowPassword(!showPassword);
  };

  const handleSignIn = async () => {
    if (!email || !password) {
      alert("Please enter both email and password.");
      return;
    }

    setIsLoading(true); // Set loading to true when sign-in starts

    try {
      const userCredential = await firebase
        .auth()
        .signInWithEmailAndPassword(email, password);
      const user = userCredential.user;

      const userDoc = await getDoc(doc(db, "users", user.uid));
      const caregiverDoc = await getDoc(doc(db, "caregivers", user.uid));

      if (caregiverDoc.exists()) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: "AdminDashboard" }],
          })
        );
      } else if (userDoc.exists()) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: "Tabs" }],
          })
        );
      } else {
        alert("User role not found.");
        // Optionally: await firebase.auth().signOut();
      }
    } catch (error) {
      alert(error.message);
    } finally {
      setIsLoading(false); // Set loading to false when sign-in finishes (success or error)
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.backButton}
      >
        <FontAwesome5 name="arrow-left" size={30} color="#c3fad9" />
      </TouchableOpacity>

      <View style={styles.textContainer}>
        <Text style={styles.title}>Hi, Welcome Back!</Text>
        <View style={styles.signupContainer}>
          <Text style={[styles.accountText, { marginRight: 5 }]}>
            Don't have an account?
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
            <Text style={styles.signupLinkText}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Image source={backImage} style={styles.image} resizeMode="contain" />

      <KeyboardAvoidingView
        style={styles.keyboardAvoidingContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#00723d"
            editable={!isLoading} // Disable input when loading
          />
          <View style={styles.passwordInputContainer}>
            <TextInput
              style={styles.passwordInput} // Use a specific style for password input
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword} // Toggle based on showPassword state
              placeholderTextColor="#00723d"
              editable={!isLoading} // Disable input when loading
            />
            <TouchableOpacity
              onPress={toggleShowPassword}
              style={styles.eyeIcon}
              disabled={isLoading} // Disable icon when loading
            >
              <FontAwesome5
                name={showPassword ? "eye" : "eye-slash"} // Change icon based on showPassword state
                size={20}
                color="#00723d"
              />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.button}
            onPress={handleSignIn}
            disabled={isLoading} // Disable button when loading
          >
            {isLoading ? (
              <ActivityIndicator color="#FFF" size="small" /> // Show spinner when loading
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#00723d",
    position: "relative",
  },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 3,
  },
  textContainer: {
    position: "absolute",
    top: 100,
    left: 40,
    alignItems: "flex-start",
    zIndex: 1,
  },
  title: {
    fontSize: 50,
    fontWeight: "bold",
    color: "#fff",
  },
  signupContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
  },
  accountText: {
    fontSize: 20,
    color: "#FFFFFF",
    fontWeight: "300",
  },
  signupLinkText: {
    fontSize: 20,
    color: "#c3fad9",
    textDecorationLine: "underline",
    fontWeight: "bold",
  },
  image: {
    position: "absolute",
    bottom: "-30%",
    left: "50%",
    transform: [{ translateX: -134.3 }],
    width: 268.6,
    zIndex: 0,
  },
  keyboardAvoidingContainer: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 0,
  },
  inputContainer: {
    width: "100%",
    backgroundColor: "white",
    padding: 38,
    borderTopLeftRadius: 39,
    borderTopRightRadius: 39,
    zIndex: 2,
    marginBottom: 0,
  },
  input: {
    width: "100%",
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 19,
    marginBottom: 15, // This is for the email input, keep it as is
    borderWidth: 2,
    borderColor: "#00723d",
    height: 60,
    fontSize: 15,
    color: "#00723d",
  },
  // New styles for password input and icon container
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 19,
    marginBottom: 15, // Apply margin bottom to the container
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
  button: {
    backgroundColor: "#00723d",
    padding: 15,
    borderRadius: 19,
    width: "100%",
    alignItems: "center",
    marginBottom: 10,
    height: 60,
    marginTop: 78,
    justifyContent: "center", // Center content vertically
  },
  buttonText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default SignInScreen;
