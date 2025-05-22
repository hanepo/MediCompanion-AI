import React, { useEffect } from "react"; // Import useEffect
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Platform, Alert } from "react-native"; // Import Platform and Alert
import * as Notifications from "expo-notifications";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Screens
import HomeScreen from "./screens/HomeScreen";
// ... (other screen imports remain the same)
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
import AddMedication from "./screens/MedicationForm"; // Your medication form

// Import the AddAppointment screen
import AdminDashboard from "./CareTakerPage/AdminDashboard";
// Import Admin Dashboard
import PatientDetails from "./CareTakerPage/PatientDetails";
// Create a Patient Details Page
import AdminSettings from "./CareTakerPage/AdminSettings";
import Colors from "./constants/Colors";

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// --- Notification Setup (GLOBAL HANDLER) ---
// This handler determines how notifications are presented when the app is in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, // Shows the notification banner
    shouldPlaySound: true, // Plays a sound
    shouldSetBadge: true, // Updates the app icon badge
  }),
});

// Function to register for permissions (can be moved to a separate utils file if preferred)
async function registerForPushNotificationsAsync() {
  let token;
  if (Platform.OS === "android") {
    // For Android, create a notification channel
    Notifications.setNotificationChannelAsync("medication_reminders", {
      name: "Medication Reminders",
      importance: Notifications.AndroidImportance.HIGH, // High importance for sound/vibration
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

  // If you ever need Expo Push Tokens for server-side pushes:
  // token = (await Notifications.getExpoPushTokenAsync()).data;
  // console.log(token);

  return token; // Not directly used for local notifications, but good to return.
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
      <Tab.Screen name="Goal" component={GoalScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Reminder" component={ReminderScreen} />
    </Tab.Navigator>
  );
};

// Main Stack Navigator
export default function App() {
  useEffect(() => {
    // 1. Request permissions when the app starts
    registerForPushNotificationsAsync();

    // 2. Listen for notifications being received while the app is in the foreground
    const foregroundSubscription =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log("Notification received (foreground):", notification);
        // You can add custom logic here, e.g., an in-app banner for a subtle reminder
      });

    // 3. Listen for user interactions with notifications (tapped)
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("Notification tapped (response):", response);
        const { notificationId, medicationId } =
          response.notification.request.content.data;

        // You can navigate to a specific screen based on the data
        // For example, navigate to a medication detail screen or mark as taken
        if (medicationId) {
          // You would typically navigate here. For now, an alert.
          // Alert.alert("Medication Reminder", `Tapped for Medication ID: ${medicationId}`);
          // Example navigation:
          // navigation.navigate('Reminder', { initialMedicationId: medicationId });
          // NOTE: Direct navigation from App.js needs a ref to the NavigationContainer
          // or passing navigation props down, which can be complex.
          // For simplicity, consider handling this within a dedicated screen or context.
          // For now, we'll just log and acknowledge.
        }
      });

    // Cleanup listeners on component unmount
    return () => {
      foregroundSubscription.remove();
      responseSubscription.remove();
    };
  }, []); // Empty dependency array means this runs once on mount

  return (
    <SafeAreaProvider>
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

          {/* Other Screens */}
          <Stack.Screen
            name="UserProfile"
            component={UserProfileScreen}
            options={{ title: "Profile" }}
          />
          <Stack.Screen
            name="AddAppointment"
            component={AddAppointment}
            options={{ title: "Add Appointment" }}
          />
          <Stack.Screen
            name="AddMedication"
            component={AddMedication}
            options={{ title: "Add Medication" }}
          />
          <Stack.Screen
            name="ChatScreen"
            component={ChatScreen}
            options={{ title: "Dr. MediCompanion" }}
          />

          <Stack.Screen
            name="AdminDashboard"
            component={AdminDashboard}
            options={{ title: "Admin Dashboard", headerShown: false }}
          />
          <Stack.Screen
            name="PatientDetails"
            component={PatientDetails}
            options={{ title: "Patient Details", headerShown: false }}
          />
          <Stack.Screen
            name="AdminSettings"
            component={AdminSettings}
            options={{ title: "Settings", headerShown: false }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
