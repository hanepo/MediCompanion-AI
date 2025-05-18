import React from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons"; // Assuming you have expo vector icons installed
import FontAwesome from "@expo/vector-icons/FontAwesome";

// Import your assets
// Make sure these paths are correct relative to this file's location
const logo = require("../assets/medicompanion-start-logo.png");
const familyImage = require("../assets/family.png");

const StartupScreen = () => {
  const navigation = useNavigation();

  const handleGetStarted = () => {
    // Navigate to your login screen - replace 'Login' with the actual name of your login screen route
    navigation.navigate("Signin");
  };

  return (
    <View style={styles.container}>
      {/* Logo */}
      <Image source={logo} style={styles.logo} resizeMode="contain" />

      {/* Health Assistant Text */}
      <Text style={styles.title}>Your own health assistant</Text>

      {/* Family Image */}
      <View
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
        }}
      >
        <Image
          source={familyImage}
          style={styles.familyImage}
          resizeMode="contain"
        />
      </View>

      {/* Get Started Section */}
      <TouchableOpacity
        style={styles.getStartedButton}
        onPress={handleGetStarted}
      >
        <Text style={styles.getStartedText}>Let's Get Started!</Text>
        <FontAwesome name="arrow-right" size={50} color="white" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#00723d", // Using a green color similar to the image - adjust if needed
    alignItems: "flex-start",
    justifyContent: "space-around", // Distribute space evenly
    paddingVertical: 50, // Add some vertical padding
    paddingHorizontal: 20,
  },
  logo: {
    width: 200, // Adjust size as needed
    height: 80, // Adjust size as needed
    marginBottom: 0,
  },
  title: {
    fontSize: 40,
    fontWeight: "900",
    color: "white",
    textAlign: "left",
    marginBottom: 0,
    marginTop: -70,
  },
  familyImage: {
    width: "90%", // Make image responsive
    height: 300, // Adjust height as needed
    marginBottom: 40,
    marginTop: -80,
  },
  getStartedButton: {
    flexDirection: "row",
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    width: "80%",
  },
  getStartedText: {
    fontSize: 40,
    fontWeight: "800",
    color: "white",
    marginRight: 10,
  },
});

export default StartupScreen;
