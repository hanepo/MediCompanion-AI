// MUST BE THE VERY FIRST IMPORT IN YOUR APP.JS OR INDEX.JS
import "react-native-gesture-handler";

import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Platform, Alert } from "react-native";
import * as Notifications from "expo-notifications";
import { SafeAreaProvider } from "react-native-safe-area-context";
// Import GestureHandlerRootView
import { GestureHandlerRootView } from "react-native-gesture-handler"; // <--- ADD THIS IMPORT

// Screens
import HomeScreen from "./screens/HomeScreen";
import CaregiverScreen from "./screens/CareGiverScreen"; // Assuming this is for patient-side linking
import GoalScreen from "./screens/GoalsScreen";
import ChatScreen from "./screens/ChatScreen";
import ReminderScreen from "./screens/ReminderScreen";
import UserProfileScreen from "./screens/UserProfileScreen";
import Notification from "./screens/Notification"; // Patient's notification/invitation screen

// StartupScreens
import SignUpScreen from "./startupPage/SignUpScreen";
import SignInScreen from "./startupPage/SignInScreen";
import CareGiverSignupScreen from "./startupPage/CareGiverSignupScreen";
import StartUpPage from "./startupPage/StartUpPage";

import AddAppointment from "./screens/AppointmentForm";
import AddMedication from "./screens/MedicationForm";

// Caregiver Pages
import AdminDashboard from "./CareTakerPage/AdminDashboard"; // Caregiver's main dashboard
import PatientDetails from "./CareTakerPage/PatientDetails"; // Caregiver views specific patient details
import AdminSettings from "./CareTakerPage/AdminSettings"; // Caregiver's settings (where you manage connections)
import PatientSchedule from "./CareTakerPage/PatientSchedule"; // Caregiver views patient's schedule

import Colors from "./constants/Colors";

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// --- Notification Setup (GLOBAL HANDLER) ---
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function registerForPushNotificationsAsync() {
  let token;
  if (Platform.OS === "android") {
    Notifications.setNotificationChannelAsync("medication_reminders", {
      name: "Medication Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    Alert.alert(
      "Notification Permission",
      "Please enable notification permissions in your device settings to receive medication reminders."
    );
    return;
  }

  return token;
}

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
            // Note: If 'Caregiver' is a patient-side screen for linking, keep it.
            // If it's meant to be the AdminDashboard, you might want to rename it or adjust logic.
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
        tabBarActiveTintColor: Colors.PRIMARY,
        tabBarInactiveTintColor: "gray",
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      {/* <Tab.Screen name="Caregiver" component={CaregiverScreen} /> // Uncomment if you have a patient-side caregiver screen */}
      <Tab.Screen name="Goal" component={GoalScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Reminder" component={ReminderScreen} />
    </Tab.Navigator>
  );
};

// Main Stack Navigator
export default function App() {
  useEffect(() => {
    registerForPushNotificationsAsync();

    const foregroundSubscription =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log("Notification received (foreground):", notification);
      });

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("Notification tapped (response):", response);
        const { notificationId, medicationId } =
          response.notification.request.content.data;

        // Note: Direct navigation from App.js needs a ref to the NavigationContainer
        // or a more advanced pattern (e.g., a root navigator utility).
        // For now, logging is sufficient, or you can implement a deep link handler.
      });

    return () => {
      foregroundSubscription.remove();
      responseSubscription.remove();
    };
  }, []);

  return (
    // The GestureHandlerRootView must wrap everything else.
    // It's the root for gesture handling.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Startup"
            screenOptions={{ headerShown: false }}
          >
            {/* Startup, Sign-In, and Sign-Up Screens */}
            <Stack.Screen name="Startup" component={StartUpPage} />
            <Stack.Screen name="Signin" component={SignInScreen} />
            <Stack.Screen name="Signup" component={SignUpScreen} />
            <Stack.Screen
              name="CareGiverSignup"
              component={CareGiverSignupScreen}
            />

            {/* Patient's Notification Screen (can be accessed from Home) */}
            <Stack.Screen
              name="Notification"
              component={Notification}
              options={{ title: "Notification", headerShown: true }}
            />

            {/* Main App (Bottom Tabs) */}
            <Stack.Screen name="Tabs" component={BottomTabNavigator} />

            {/* Other Screens (User Profile, Forms, Caregiver Specific) */}
            <Stack.Screen
              name="UserProfile"
              component={UserProfileScreen}
              options={{ title: "Profile", headerShown: true }}
            />
            <Stack.Screen
              name="AddAppointment"
              component={AddAppointment}
              options={{ title: "Add Appointment", headerShown: true }}
            />
            <Stack.Screen
              name="AddMedication"
              component={AddMedication}
              options={{ title: "Add Medication", headerShown: true }}
            />
            <Stack.Screen
              name="ChatScreen"
              component={ChatScreen}
              options={{ title: "Dr. MediCompanion", headerShown: true }}
            />

            {/* Caregiver Specific Screens */}
            <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
            <Stack.Screen name="PatientDetails" component={PatientDetails} />
            <Stack.Screen name="AdminSettings" component={AdminSettings} />
            <Stack.Screen
              name="PatientSchedule"
              component={PatientSchedule}
              options={{ title: "Patient Schedule", headerShown: true }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
