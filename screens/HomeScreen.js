import React, { useEffect, useState } from "react";
import { LineChart } from "react-native-chart-kit";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  ImageBackground,
  ActivityIndicator, // Make sure to import ActivityIndicator if not already
} from "react-native";
import globalStyles from "../StyleFolder/stylesheet";
import {
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import moment from "moment";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import tablet from "../assets/tablet.png";
import capsule from "../assets/capsule.png";
import drop from "../assets/drop.png";
import syrup_ml from "../assets/syrup(ml).png";
import syrup_spoon from "../assets/syrup(spoon).png";
import injection from "../assets/injection.png";
import Colors from "../constants/Colors";
import * as Animatable from "react-native-animatable";
import Ionicons from "@expo/vector-icons/Ionicons";

const medicationIcons = {
  Tablet: tablet,
  Capsules: capsule,
  Drops: drop,
  "Syrup (ml)": syrup_ml,
  "Syrup (spoon)": syrup_spoon,
  Injection: injection,
  Other: tablet,
};

const logo = require("../assets/appbar-logo.png");
const profileIcon = require("../assets/profile.png");
const happyIcon = require("../assets/happy.png");
const neutralIcon = require("../assets/moderate.png");
const sadIcon = require("../assets/sad.png");
const bannerBackground = require("../assets/banner-background.png");
const nurseBanner = require("../assets/nurse.png");
const appointmentBg = require("../assets/appointment-image.png");

const quotes = [
  "Small steps every day lead to big results over time. Stay consistent!",
  "Your health is an investment, not an expense. Take care of yourself!",
  "Every new day is a chance to improve your health. Keep going!",
  "Taking care of your body today will reward you in the future.",
  "Success is the sum of small efforts repeated daily. Stay on track!",
];

const screenWidth = Dimensions.get("window").width;

const HomeScreen = ({ navigation }) => {
  const [nextMedication, setNextMedication] = useState(null);
  const [nextAppointment, setNextAppointment] = useState(null);
  const [quote, setQuote] = useState("");
  const [adherenceData, setAdherenceData] = useState({
    adherencePercentage: 0,
    totalMedications: 0,
    takenMedications: 0,
    missedMedications: 0,
  });
  const [graphData, setGraphData] = useState(Array(7).fill(0));
  const [yAxisTicks, setYAxisTicks] = useState([0, 25, 50, 75, 100]);
  const [dailyProgress, setDailyProgress] = useState({
    percentage: 0,
    takenCount: 0,
    totalCount: 0,
  });
  const [userNickname, setUserNickname] = useState("User");
  const [todayFeeling, setTodayFeeling] = useState(null);
  const [dailyQuote, setDailyQuote] = useState("");
  const [quoteDisplayKey, setQuoteDisplayKey] = useState(0);

  // --- NEW STATE FOR NOTIFICATION BADGE ---
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  // --- END NEW STATE ---

  useEffect(() => {
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);

    const fetchUserNickname = async () => {
      const user = auth.currentUser;
      if (user) {
        try {
          const userDocRef = doc(db, "users", user.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            if (userData.nickname) {
              setUserNickname(userData.nickname);
            }
          }
        } catch (error) {
          console.error("Error fetching user nickname:", error);
        }
      }
    };
    fetchUserNickname();

    const unsubscribeMedications = fetchNextMedication();
    const unsubscribeAppointments = fetchNextAppointment();
    const unsubscribeAdherence = fetchAdherenceData();
    const unsubscribeAdherenceGraph = fetchMedicationAdherenceForGraph();
    const unsubscribeDailyProgress = fetchDailyProgress();
    const unsubscribeDailyFeeling = fetchDailyFeeling();
    // --- NEW: Subscribe to pending invitations ---
    const unsubscribeInvitations = checkPendingInvitations();
    // --- END NEW ---

    return () => {
      unsubscribeMedications && unsubscribeMedications();
      unsubscribeAppointments && unsubscribeAppointments();
      unsubscribeAdherence && unsubscribeAdherence();
      unsubscribeAdherenceGraph && unsubscribeAdherenceGraph();
      unsubscribeDailyProgress && unsubscribeDailyProgress();
      unsubscribeDailyFeeling && unsubscribeDailyFeeling();
      // --- NEW: Unsubscribe from invitations ---
      unsubscribeInvitations && unsubscribeInvitations();
      // --- END NEW ---
    };
  }, []);

  // Function to check for pending invitations
  const checkPendingInvitations = () => {
    const user = auth.currentUser;
    if (!user) {
      setHasNewNotifications(false);
      return () => {}; // Return an empty unsubscribe function
    }

    // This query assumes invitations for the current user are stored
    // in 'users/{userId}/pendingCaregiverInvitations'
    const invitationsRef = collection(
      db,
      "users",
      user.uid,
      "pendingCaregiverInvitations"
    );
    const q = query(invitationsRef, where("status", "==", "pending"));

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        // If there's at least one document, set hasNewNotifications to true
        setHasNewNotifications(!querySnapshot.empty);
      },
      (error) => {
        console.error("Error checking pending invitations:", error);
        setHasNewNotifications(false); // Default to no notifications on error
      }
    );
    return unsubscribe;
  };

  // Function to generate a quote based on feeling
  const generateMotivationalQuote = (feeling) => {
    let quote;
    switch (feeling) {
      case "happy":
        quote = "Keep shining! Your positive energy is contagious. ✨";
        break;
      case "neutral":
        quote =
          "Every day holds new possibilities. Take a moment to find yours. 🌈";
        break;
      case "sad":
        quote =
          "It's okay to feel down sometimes. Remember, even the smallest step forward is progress. You've got this. 💪";
        break;
      default:
        quote = quotes[Math.floor(Math.random() * quotes.length)]; // Fallback to random general quote
    }
    return quote;
  };

  // Function to save daily feeling and quote to Firestore
  const saveDailyFeeling = async (feeling) => {
    const user = auth.currentUser;
    if (!user) return;

    const todayFormatted = moment().format("YYYY-MM-DD");
    const feelingDocRef = doc(
      db,
      "users",
      user.uid,
      "dailyFeelings",
      todayFormatted
    );

    try {
      const generatedQuote = generateMotivationalQuote(feeling);
      await setDoc(feelingDocRef, {
        feeling: feeling,
        quote: generatedQuote,
        timestamp: serverTimestamp(),
      });
      setTodayFeeling(feeling);
      setDailyQuote(generatedQuote);
      setQuoteDisplayKey((prevKey) => prevKey + 1); // Trigger re-render of quote with animation
    } catch (error) {
      console.error("Error saving daily feeling: ", error);
    }
  };

  // Function to fetch daily feeling and quote from Firestore
  const fetchDailyFeeling = () => {
    const user = auth.currentUser;
    if (!user) return () => {};

    const todayFormatted = moment().format("YYYY-MM-DD");
    const feelingDocRef = doc(
      db,
      "users",
      user.uid,
      "dailyFeelings",
      todayFormatted
    );

    const unsubscribe = onSnapshot(
      feelingDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setTodayFeeling(data.feeling);
          setDailyQuote(data.quote);
        } else {
          setTodayFeeling(null); // Reset if no feeling logged today
          setDailyQuote(""); // Clear daily quote
        }
      },
      (error) => {
        console.error("Error fetching daily feeling: ", error);
      }
    );

    return unsubscribe;
  };

  const fetchNextMedication = () => {
    try {
      const user = auth.currentUser;
      if (!user) return () => {};

      const medicationsRef = collection(db, "users", user.uid, "medications");
      const q = query(
        medicationsRef,
        where("date", "==", moment().format("YYYY-MM-DD"))
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const medications = [];
        querySnapshot.forEach((doc) => {
          medications.push({ id: doc.id, ...doc.data() });
        });

        medications.sort((a, b) =>
          moment(a.time, "h:mm A").diff(moment(b.time, "h:mm A"))
        );

        const now = moment();
        const nextMed = medications.find((med) =>
          moment(med.time, "h:mm A").isAfter(now)
        );

        setNextMedication(nextMed || null);
      });

      return unsubscribe;
    } catch (error) {
      console.error("Error fetching medications: ", error);
      return () => {};
    }
  };

  const fetchNextAppointment = () => {
    try {
      const user = auth.currentUser;
      if (!user) return () => {};

      const appointmentsRef = collection(db, "users", user.uid, "appointments");
      const today = moment().format("YYYY-MM-DD"); // Get today's date once

      const q = query(
        appointmentsRef,
        where("date", "==", today) // Fetch appointments only for today
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const currentDayAppointments = [];
        querySnapshot.forEach((doc) => {
          currentDayAppointments.push({ id: doc.id, ...doc.data() });
        });

        // Sort appointments by time (ascending)
        currentDayAppointments.sort((a, b) =>
          moment(a.time, "h:mm A").diff(moment(b.time, "h:mm A"))
        );

        const now = moment();
        // Find the first appointment that is in the future relative to the current time
        const nextApp = currentDayAppointments.find((appointment) =>
          moment(
            `${appointment.date} ${appointment.time}`,
            "YYYY-MM-DD h:mm A"
          ).isAfter(now)
        );

        setNextAppointment(nextApp || null); // Set to the next appointment or null if none
      });

      return unsubscribe;
    } catch (error) {
      console.error("Error fetching appointments: ", error);
      return () => {};
    }
  };

  const fetchAdherenceData = () => {
    try {
      const user = auth.currentUser;
      if (!user) return () => {};

      const today = moment().format("YYYY-MM-DD");
      const sevenDaysAgo = moment().subtract(6, "days").format("YYYY-MM-DD");

      const adherenceRef = collection(db, "users", user.uid, "medications");
      const q = query(adherenceRef, where("date", ">=", sevenDaysAgo));

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const medications = [];

        querySnapshot.forEach((doc) => {
          medications.push(doc.data());
        });

        const adherenceStats = calculateAdherence(medications);
        setAdherenceData(adherenceStats);
      });

      return unsubscribe;
    } catch (error) {
      console.error("Error fetching adherence data: ", error);
      return () => {};
    }
  };

  const calculateAdherence = (medications) => {
    const adherenceByDay = {};

    for (let i = 0; i < 7; i++) {
      const date = moment().subtract(i, "days").format("YYYY-MM-DD");
      adherenceByDay[date] = { total: 0, taken: 0 };
    }

    medications.forEach((med) => {
      const { date, taken } = med;
      if (adherenceByDay[date]) {
        adherenceByDay[date].total++;
        if (taken) adherenceByDay[date].taken++;
      }
    });

    let totalMedications = 0;
    let takenMedications = 0;

    Object.values(adherenceByDay).forEach((day) => {
      totalMedications += day.total;
      takenMedications += day.taken;
    });

    const adherencePercentage =
      totalMedications > 0
        ? ((takenMedications / totalMedications) * 100).toFixed(2)
        : 0;

    return {
      adherencePercentage,
      totalMedications,
      takenMedications,
      missedMedications: totalMedications - takenMedications,
      adherenceByDay,
    };
  };

  const fetchMedicationAdherenceForGraph = () => {
    try {
      const user = auth.currentUser;
      if (!user) return () => {};

      const medicationsRef = collection(db, "users", user.uid, "medications");
      // Query for medications from today and the past 6 days (7 days total)
      const sevenDaysAgo = moment().subtract(6, "days").format("YYYY-MM-DD");

      const q = query(medicationsRef, where("date", ">=", sevenDaysAgo));

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const medications = [];
        querySnapshot.forEach((doc) => {
          medications.push({ id: doc.id, ...doc.data() });
        });

        const adherenceData = calculateAdherenceForGraph(medications);
        setGraphData(adherenceData);

        // Y-axis ticks are now fixed for percentage (0-100)
        setYAxisTicks([0, 25, 50, 75, 100]);
      });

      return unsubscribe;
    } catch (error) {
      console.error("Error fetching medication adherence data: ", error);
      return () => {};
    }
  };

  const calculateAdherenceForGraph = (medications) => {
    const adherenceMap = new Map();
    // Initialize map for the last 7 days (today and past 6 days) with 0% adherence
    // This ensures all 7 days are represented, even if no meds were scheduled.
    for (let i = 6; i >= 0; i--) {
      const date = moment().subtract(i, "days").format("YYYY-MM-DD");
      adherenceMap.set(date, { total: 0, taken: 0 });
    }

    medications.forEach((med) => {
      // Ensure the medication date is within our 7-day range
      if (adherenceMap.has(med.date)) {
        const current = adherenceMap.get(med.date);
        current.total++;
        if (med.taken) {
          current.taken++;
        }
        adherenceMap.set(med.date, current);
      }
    });

    const dailyPercentages = Array.from(adherenceMap.values()).map(
      (dayData) => {
        if (dayData.total === 0) {
          return 100; // If no medications scheduled for that day, consider 100% adherence
        }
        return (dayData.taken / dayData.total) * 100;
      }
    );

    return dailyPercentages;
  };

  const fetchDailyProgress = () => {
    try {
      const user = auth.currentUser;
      if (!user) return () => {};

      const todayFormatted = moment().format("YYYY-MM-DD");
      const waterGoal = 8;

      const medicationsRef = collection(db, "users", user.uid, "medications");
      const medQuery = query(
        medicationsRef,
        where("date", "==", todayFormatted)
      );

      const waterDocRef = doc(
        db,
        "users",
        user.uid,
        "waterIntake",
        todayFormatted
      );

      const unsubscribeMedications = onSnapshot(medQuery, (querySnapshot) => {
        let totalMedicationsToday = 0;
        let takenMedicationsToday = 0;
        querySnapshot.forEach((doc) => {
          totalMedicationsToday++;
          if (doc.data().taken) {
            takenMedicationsToday++;
          }
        });

        getDoc(waterDocRef).then((waterSnap) => {
          const waterTakenToday = waterSnap.exists()
            ? waterSnap.data().amount
            : 0;

          const totalGoals = totalMedicationsToday + waterGoal;
          const takenGoals = takenMedicationsToday + waterTakenToday;
          const percentage =
            totalGoals > 0 ? ((takenGoals / totalGoals) * 100).toFixed(0) : 0;

          setDailyProgress({
            percentage: parseFloat(percentage),
            takenCount: takenMedicationsToday + waterTakenToday,
            totalCount: totalMedicationsToday + waterGoal,
          });
        });
      });

      const unsubscribeWater = onSnapshot(
        doc(db, "users", user.uid, "waterIntake", todayFormatted),
        (docSnap) => {
          const waterTakenToday = docSnap.exists() ? docSnap.data().amount : 0;

          getDocs(medQuery).then((querySnapshot) => {
            let totalMedicationsToday = 0;
            let takenMedicationsToday = 0;
            querySnapshot.forEach((doc) => {
              totalMedicationsToday++;
              if (doc.data().taken) {
                takenMedicationsToday++;
              }
            });

            const totalGoals = totalMedicationsToday + waterGoal;
            const takenGoals = takenMedicationsToday + waterTakenToday;
            const percentage =
              totalGoals > 0 ? ((takenGoals / totalGoals) * 100).toFixed(0) : 0;

            setDailyProgress({
              percentage: parseFloat(percentage),
              takenCount: takenMedicationsToday + waterTakenToday,
              totalCount: totalMedicationsToday + waterGoal,
            });
          });
        }
      );

      return () => {
        unsubscribeMedications();
        unsubscribeWater();
      };
    } catch (error) {
      console.error("Error fetching daily progress: ", error);
      return () => {};
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#F5F8FC" }}>
      {/* App Bar */}
      <View style={globalStyles.appBar}>
        <Image source={logo} style={globalStyles.logo} />
        <View style={styles.rightAppBar}>
          <TouchableOpacity onPress={() => navigation.navigate("Notification")}>
            {/* Conditional rendering of the badge */}
            <Ionicons name="notifications" size={34} color={Colors.PRIMARY} />
            {hasNewNotifications && <View style={styles.notificationBadge} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate("UserProfile")}>
            <Image source={profileIcon} style={globalStyles.profileIcon} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.container}>
        {/* Welcome Banner */}
        <View style={styles.fullBanner}>
          <Image source={nurseBanner} style={styles.nurseImage} />
          <ImageBackground
            source={bannerBackground}
            style={styles.welcomeBanner}
            imageStyle={{ borderRadius: 19 }}
          >
            <View>
              <Text style={styles.hiText}>
                Hi, <Text style={styles.userText}>{userNickname}</Text>{" "}
              </Text>

              {todayFeeling ? (
                // If feeling is logged, show quote
                <Animatable.Text
                  key={quoteDisplayKey}
                  animation="fadeIn"
                  duration={800}
                  style={styles.dailyQuoteText}
                >
                  "{dailyQuote}"
                </Animatable.Text>
              ) : (
                // Else show welcome and ask how user is feeling
                <>
                  <Text style={styles.welcomeText}>Welcome Back!</Text>
                  <Text style={styles.feelingText}>
                    How are you feeling today?
                  </Text>
                </>
              )}
            </View>

            {todayFeeling ? (
              // If feeling is already logged, display the selected icon as a static indicator
              <Image
                source={
                  todayFeeling === "happy"
                    ? happyIcon
                    : todayFeeling === "neutral"
                    ? neutralIcon
                    : sadIcon
                }
                style={[styles.emotionIcon, styles.selectedEmotionIcon]}
              />
            ) : (
              // Else show buttons to select a feeling
              <View style={styles.emotionContainer}>
                <TouchableOpacity onPress={() => saveDailyFeeling("happy")}>
                  <Image source={happyIcon} style={styles.emotionIcon} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => saveDailyFeeling("neutral")}>
                  <Image source={neutralIcon} style={styles.emotionIcon} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => saveDailyFeeling("sad")}>
                  <Image source={sadIcon} style={styles.emotionIcon} />
                </TouchableOpacity>
              </View>
            )}
          </ImageBackground>
        </View>

        {/* Medication Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Medication</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Reminder")}>
              <Text style={styles.viewMore}>View More</Text>
            </TouchableOpacity>
          </View>
          {nextMedication ? (
            <View style={styles.medicationBanner}>
              <View style={styles.imageContainer}>
                <Image
                  source={
                    medicationIcons[
                      nextMedication.type?.name ||
                        nextMedication.type ||
                        "Other"
                    ]
                  } // Added fallback for type
                  style={styles.medicationIcon}
                />
              </View>
              <View style={styles.medicationDetails}>
                <Text style={styles.medicationDose}>
                  {nextMedication.dose || "N/A"}
                </Text>
                <Text style={styles.medicationName}>{nextMedication.name}</Text>
                <View style={styles.medicationTime}>
                  <MaterialIcons
                    name="access-time-filled"
                    size={20}
                    color="black"
                  />
                  <Text>{nextMedication.time}</Text>
                </View>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => navigation.navigate("AddMedication")}
              style={styles.emptyState}
            >
              <Text style={styles.noMedicationText}>
                You complete all of your medication today!{"\n"}
                +Click here to add a new one
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {/* Appointment Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Appointment</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Reminder")}>
              <Text style={styles.viewMore}>View More</Text>
            </TouchableOpacity>
          </View>
          {nextAppointment ? (
            <View style={styles.appointmentBanner}>
              <View style={styles.appointmentDetails}>
                <Text style={styles.appointmentDoctor}>
                  {nextAppointment.doctorName}, {nextAppointment.location}
                </Text>
                <Text style={styles.appointmentText}>
                  {nextAppointment.title}
                </Text>
                <View style={styles.appointmentTime}>
                  <MaterialIcons
                    name="access-time-filled"
                    size={20}
                    color="black"
                  />
                  <Text style={styles.appointmentDoctor}>
                    {moment(nextAppointment.date).format("Do MMMM YYYY")},{" "}
                    {moment(nextAppointment.time, "h:mm A").format("h:mm A")}
                  </Text>
                </View>
              </View>
              <Image source={appointmentBg} style={styles.appointmentImage} />
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => navigation.navigate("AddAppointment")}
              style={styles.emptyState}
            >
              <Text style={styles.noMedicationText}>
                You have no Appointment today.{"\n"}
                +Click here to add a new one
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {/* Goals Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Goals</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Goal")}>
              <Text style={styles.viewMore}>View More</Text>
            </TouchableOpacity>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressBarBackground}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${dailyProgress.percentage}%` },
              ]}
            >
              <Text style={styles.percentageText}>
                {dailyProgress.percentage}%
              </Text>
            </View>
          </View>
        </View>
        {/* Progress Graph */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Progress Graph</Text>
          </View>

          {/* Add a conditional render for graphData.length > 0 if you want to show a "no data" message */}
          {graphData.length > 0 &&
          graphData.some((val) => val !== null && val !== undefined) ? ( // Check if there's actual data
            <LineChart
              data={{
                // Labels for the last 7 days (today and past 6 days)
                labels: graphData.map(
                  (_, index) =>
                    moment()
                      .subtract(6 - index, "days") // <--- CHANGE THIS LINE (from 7 to 6)
                      .format("D") // Displays just the day number
                ),
                datasets: [{ data: graphData }],
              }}
              width={screenWidth - 40}
              height={220}
              yAxisLabel="" // No y-axis label needed like "Adherence"
              yAxisSuffix="%" // <--- ADD THIS LINE
              yAxisInterval={1}
              fromZero={true}
              yLabelsOffset={15} // <--- ADD THIS LINE (helps prevent labels from overlapping the line)
              chartConfig={{
                backgroundColor: "#f3f3f3",
                backgroundGradientFrom: "#ffffff",
                backgroundGradientTo: "#ffffff",
                decimalPlaces: 0, // <--- CHANGE THIS LINE (show whole numbers for percentage)
                color: (opacity = 1) => `rgba(0, 114, 61, ${opacity})`, // Blue for adherence
                labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                propsForDots: {
                  r: "6",
                  strokeWidth: "2",
                  stroke: Colors.PRIMARY,
                },
                formatYLabel: (yValue) => `${yValue}%`, // <--- ADD THIS LINE (formats Y-axis labels)
              }}
              bezier
              style={{ marginVertical: 8, borderRadius: 16 }}
            />
          ) : (
            // <--- ADD THIS ELSE BLOCK
            <Text style={styles.noDataText}>
              No medication adherence data available for the last 7 days.
            </Text>
          )}

          <Text style={styles.graphLabel}>
            Medication Adherence (Last 7 Days)
          </Text>
        </View>

        {/* Daily Health Insights */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Daily Health Insights</Text>
          </View>
          <View style={styles.insightsBanner}>
            {adherenceData.totalMedications > 0 ? (
              <>
                <Text style={styles.insightText}>
                  You took {adherenceData.adherencePercentage}% of your
                  medications this week!{" "}
                  {adherenceData.adherencePercentage >= 90
                    ? "Keep it up! 🎉"
                    : "Stay consistent! ⏰"}
                </Text>
                <Text style={styles.insightText}>
                  Reminder: You missed {adherenceData.missedMedications}{" "}
                  medication(s) this week.
                </Text>
              </>
            ) : (
              <Text style={styles.insightText}>
                No medication data available for the last 7 days.
              </Text>
            )}
          </View>
        </View>
        {/* Motivational Quotes & Health Tips */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Motivational Quotes</Text>
          </View>
          <View style={styles.quoteBanner}>
            <Text style={styles.quoteText}>{quote}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  // Container
  container: {
    paddingHorizontal: 22,
    backgroundColor: "white",
  },

  // App BAr
  rightAppBar: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 10,
  },

  //Notification
  rightAppBar: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  notificationBadge: {
    position: "absolute",
    top: 5,
    right: 25,
    backgroundColor: "red",
    borderRadius: 6,
    width: 12,
    height: 12,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },

  // Welcome Banner
  fullBanner: {},
  nurseImage: {
    width: 86.7,
    height: 68.1,
    marginBottom: -19,
    zIndex: 3,
    marginLeft: 142,
  },
  welcomeBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderRadius: 19,
    marginBottom: 20,
    height: 145,
  },
  hiText: {
    fontSize: 27,
    color: "white",
  },
  userText: {
    fontSize: 27,
    fontWeight: "bold",
    color: "white",
  },
  welcomeText: {
    fontSize: 27,
    color: "#333",
    color: "white",
  },
  feelingText: {
    fontSize: 14,
    color: "white",
  },
  emotionContainer: {
    flexDirection: "row",
    gap: 3,
  },
  emotionIcon: {
    width: 44,
    height: 44,
    resizeMode: "contain",
  },
  dailyQuoteText: {
    // <--- ADD THIS NEW STYLE
    fontSize: 17,
    color: "white",
    marginTop: 5,
    fontStyle: "italic",
    fontWeight: "800",
  },
  selectedEmotionIcon: {
    // <--- ADD THIS NEW STYLE
    borderWidth: 2,
    borderColor: "white", // Highlight the selected icon
    borderRadius: 22, // Should match emotionIcon's border radius
  },

  // Section Header
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#00723d",
  },
  viewMore: {
    fontSize: 16,
    color: "#00a85a",
  },

  // Medication Banner
  medicationBanner: {
    height: 122.2,
    backgroundColor: "#eef0f4",
    padding: 20,
    borderRadius: 35,
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  imageContainer: {
    backgroundColor: "white",
    width: 90,
    height: 90,
    borderRadius: 22,
    justifyContent: "center", // Center the image vertically
    alignItems: "center", // Center the image horizontally
  },
  medicationIcon: {
    width: 46.3,
    height: 53.4,
    resizeMode: "contain",
  },
  medicationDetails: {
    flex: 1,
  },
  medicationDose: {
    fontSize: 15,
    color: "black",
  },
  medicationName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "black",
  },
  medicationTime: {
    fontSize: 15,
    color: "black",
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: 5,
  },
  emptyState: {
    height: 122.2,
    backgroundColor: "#eef0f4",
    padding: 20,
    borderRadius: 35,
  },
  noMedicationText: {
    textAlign: "center",
    color: "#888",
    fontSize: 16,
    marginVertical: "auto",
    marginHorizontal: "auto",
  },

  // Appointment Banner
  appointmentBanner: {
    height: 122.2,
    backgroundColor: "#eef0f4",
    padding: 20,
    borderRadius: 35,
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  appointmentDoctor: {
    fontSize: 15,
    color: "black",
  },
  appointmentDetails: {
    flex: 1,
  },
  appointmentText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "black",
  },
  appointmentTime: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  appointmentImage: {
    position: "absolute",
    width: 91.7,
    height: 106,
    right: 20,
    bottom: 0,
    zIndex: 0,
    resizeMode: "contain",
  },

  // Goals Banner
  goalsBanner: {
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 15,
    shadowColor: "#A6D49F",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  goalsText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10, // Added space below text for the progress bar
  },
  // --- NEW Styles for Progress Bar ---
  progressBarBackground: {
    height: 66,
    backgroundColor: "#eef0f4",
    borderRadius: 35,
    overflow: "hidden", // Ensures the fill stays within bounds
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: Colors.PRIMARY, // Use a vibrant color for the fill
    borderRadius: 35,
    paddingLeft: 20,
  },
  percentageText: {
    color: "white",
    fontWeight: "900",
    fontSize: 24,
    marginVertical: "auto",
  },
  // --- END NEW Styles ---

  //Progression Graph
  progressGraph: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 150,
    backgroundColor: Colors.PRIMARY,
    borderRadius: 10,
    padding: 10,
  },
  graphBarContainer: {
    alignItems: "center",
    width: "12%",
  },
  graphBar: {
    width: "80%",
    backgroundColor: Colors.PRIMARY,
    borderRadius: 5,
  },
  graphBarLabel: {
    fontSize: 12,
    color: Colors.PRIMARY,
    marginTop: 5,
  },
  graphLabel: {
    fontSize: 14,
    color: Colors.PRIMARY,
    textAlign: "center",
    marginTop: 10,
  },
  noDataText: {
    textAlign: "center",
    color: "#888",
    marginVertical: 20,
    fontSize: 16,
  },
  insightsBanner: {
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  insightText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 5,
  },
  quoteBanner: {
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  quoteText: {
    fontSize: 14,
    color: "#333",
    fontStyle: "italic",
  },
});
