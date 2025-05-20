import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import Ionicons from "react-native-vector-icons/Ionicons";

// Screens
import HomeScreen from "./screens/HomeScreen";
import CaregiverScreen from "./screens/CareGiverScreen";
import GoalScreen from "./screens/GoalsScreen";
import ChatScreen from "./screens/ChatScreen";
import ReminderScreen from "./screens/ReminderScreen";
import UserProfileScreen from "./screens/UserProfileScreen";
// StartupScreens
import SignUpScreen from "./startupPage/SignUpScreen";
import SignInScreen from "./startupPage/SignInScreen";
import CareGiverSignupScreen from "./startupPage/CareGiverSignupScreen";
import StartUpPage from "./startupPage/StartUpPage";

import AddAppointment from "./screens/AppointmentForm";
import AddMedication from "./screens/MedicationForm";

// Import the AddAppointment screen
import AdminDashboard from "./CareTakerPage/AdminDashboard";
// Import Admin Dashboard
import PatientDetails from "./CareTakerPage/PatientDetails";
// Create a Patient Details Page
import AdminSettings from "./CareTakerPage/AdminSettings";

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Bottom Tab Navigator
const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === "Home") {
            iconName = focused ? "home" : "home-outline";
          } else if (route.name === "Caregiver") {
            iconName = focused ? "people" : "people-outline";
          } else if (route.name === "Goal") {
            iconName = focused ? "trophy" : "trophy-outline";
          } else if (route.name === "Chat") {
            iconName = focused ? "chatbubbles" : "chatbubbles-outline";
          } else if (route.name === "Reminder") {
            iconName = focused ? "alarm" : "alarm-outline";
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "tomato",
        tabBarInactiveTintColor: "gray",
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Caregiver" component={CaregiverScreen} />
      <Tab.Screen name="Goal" component={GoalScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Reminder" component={ReminderScreen} />
    </Tab.Navigator>
  );
};

// Main Stack Navigator
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Startup" headerMode="none">
        {/* Startup, Sign-In, and Sign-Up Screens */}
        <Stack.Screen
          name="Startup"
          component={StartUpPage}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Signin"
          component={SignInScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Signup"
          component={SignUpScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CareGiverSignup"
          component={CareGiverSignupScreen}
        />

        {/* Main App (Bottom Tabs) */}
        <Stack.Screen
          name="Tabs"
          component={BottomTabNavigator}
          options={{ headerShown: false }}
        />
        {/* User Profile Screen */}
        <Stack.Screen
          name="UserProfile"
          component={UserProfileScreen}
          options={{ title: "Profile" }}
        />
        {/* Add Appointment Screen */}
        <Stack.Screen
          name="AddAppointment"
          component={AddAppointment}
          options={{ title: "Add Appointment" }}
        />
        {/* Add Medication Screen */}
        <Stack.Screen
          name="AddMedication"
          component={AddMedication}
          options={{ title: "Add Medication" }}
        />
        {/* Admin Dashboard Screen */}
        <Stack.Screen
          name="AdminDashboard"
          component={AdminDashboard}
          options={{ title: "Admin Dashboard", headerShown: false }}
        />
        {/* Patient Details Screen */}
        <Stack.Screen
          name="PatientDetails"
          component={PatientDetails}
          options={{ title: "Patient Details", headerShown: false }}
        />
        {/* Admin Settings Screen */}
        <Stack.Screen
          name="AdminSettings"
          component={AdminSettings}
          options={{ title: "Settings", headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
