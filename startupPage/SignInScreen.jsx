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
  const navigation = useNavigation();

  const handleSignIn = async () => {
    if (!email || !password) {
      alert("Please enter both email and password.");
      return;
    }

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
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.backButton}
      >
        <FontAwesome5 name="arrow-left" size={24} color="#c3fad9" />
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
          />
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholderTextColor="#00723d"
          />
          <TouchableOpacity style={styles.button} onPress={handleSignIn}>
            <Text style={styles.buttonText}>Sign In</Text>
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
    marginBottom: 15,
    borderWidth: 2,
    borderColor: "#00723d",
    height: 60,
    fontSize: 15,
    color: "#00723d",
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
  },
  buttonText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default SignInScreen;
