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
} from "react-native";
import globalStyles from "../StyleFolder/stylesheet";
import {
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  doc,
  getDoc, // Make sure getDoc is imported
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
  const [yAxisTicks, setYAxisTicks] = useState([0, 1, 2]);
  const [dailyProgress, setDailyProgress] = useState({
    percentage: 0,
    takenCount: 0,
    totalCount: 0,
  });
  // --- NEW STATE FOR NICKNAME ---
  const [userNickname, setUserNickname] = useState("User"); // Default to "User"
  // --- END NEW STATE ---

  useEffect(() => {
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);

    // --- NEW: Fetch User Nickname ---
    const fetchUserNickname = async () => {
      const user = auth.currentUser;
      if (user) {
        try {
          // Assuming user nicknames are stored in a 'users' collection
          // where each document ID is the user's UID.
          const userDocRef = doc(db, "users", user.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            if (userData.nickname) {
              // Assuming 'nickname' is the field name
              setUserNickname(userData.nickname);
            }
          }
        } catch (error) {
          console.error("Error fetching user nickname:", error);
        }
      }
    };
    fetchUserNickname();
    // --- END NEW: Fetch User Nickname ---

    const unsubscribeMedications = fetchNextMedication();
    const unsubscribeAppointments = fetchNextAppointment();
    const unsubscribeAdherence = fetchAdherenceData();
    const unsubscribeAdherenceGraph = fetchMedicationAdherenceForGraph();
    const unsubscribeDailyProgress = fetchDailyProgress();

    return () => {
      unsubscribeMedications && unsubscribeMedications();
      unsubscribeAppointments && unsubscribeAppointments();
      unsubscribeAdherence && unsubscribeAdherence();
      unsubscribeAdherenceGraph && unsubscribeAdherenceGraph();
      unsubscribeDailyProgress && unsubscribeDailyProgress();
    };
  }, []);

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
      const q = query(
        appointmentsRef,
        where("date", "==", moment().format("YYYY-MM-DD"))
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const appointments = [];
        querySnapshot.forEach((doc) => {
          appointments.push({ id: doc.id, ...doc.data() });
        });

        setNextAppointment(appointments.length > 0 ? appointments[0] : null);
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
      const sevenDaysAgo = moment().subtract(7, "days").format("YYYY-MM-DD");

      const q = query(medicationsRef, where("date", ">=", sevenDaysAgo));

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const medications = [];
        querySnapshot.forEach((doc) => {
          medications.push({ id: doc.id, ...doc.data() });
        });

        const adherenceData = calculateAdherenceForGraph(medications);
        setGraphData(adherenceData);

        const maxAdherence = Math.max(...adherenceData, 2);
        setYAxisTicks(Array.from({ length: maxAdherence + 1 }, (_, i) => i));
      });

      return unsubscribe;
    } catch (error) {
      console.error("Error fetching medication adherence data: ", error);
      return () => {};
    }
  };

  const calculateAdherenceForGraph = (medications) => {
    const adherenceData = Array(7).fill(0);
    const now = moment();

    medications.forEach((med) => {
      const dayIndex = 6 - now.diff(moment(med.date), "days");
      if (dayIndex >= 0 && dayIndex < 7) {
        adherenceData[dayIndex] += med.taken ? 1 : 0;
      }
    });

    return adherenceData;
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

      const unsubscribeWater = onSnapshot(waterDocRef, (docSnap) => {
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
      });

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
        <TouchableOpacity onPress={() => navigation.navigate("UserProfile")}>
          <Image source={profileIcon} style={globalStyles.profileIcon} />
        </TouchableOpacity>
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
                {/* Use userNickname state */}
              </Text>
              <Text style={styles.welcomeText}>Welcome Back!</Text>
              <Text style={styles.feelingText}>How are you feeling today?</Text>
            </View>

            <View style={styles.emotionContainer}>
              <TouchableOpacity>
                <Image source={happyIcon} style={styles.emotionIcon} />
              </TouchableOpacity>
              <TouchableOpacity>
                <Image source={neutralIcon} style={styles.emotionIcon} />
              </TouchableOpacity>
              <TouchableOpacity>
                <Image source={sadIcon} style={styles.emotionIcon} />
              </TouchableOpacity>
            </View>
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
            <Text style={styles.noMedicationText}>
              No medications for today.
            </Text>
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
            <Text style={styles.noAppointmentText}>
              No appointments for today.
            </Text>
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

          <LineChart
            data={{
              labels: graphData.map((_, index) =>
                moment()
                  .subtract(6 - index, "days")
                  .format("D")
              ),
              datasets: [{ data: graphData }],
            }}
            width={screenWidth - 40}
            height={220}
            yAxisLabel=""
            yAxisInterval={1}
            fromZero={true}
            chartConfig={{
              backgroundColor: "#f3f3f3",
              backgroundGradientFrom: "#ffffff",
              backgroundGradientTo: "#ffffff",
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(0, 123, 255, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              propsForDots: { r: "6", strokeWidth: "2", stroke: "#007bff" },
            }}
            bezier
            style={{ marginVertical: 8, borderRadius: 16 }}
          />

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
                  Reminder: You missed {adherenceData.missedMedications} doses
                  this week.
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
  noMedicationText: {
    textAlign: "center",
    color: "#888",
    fontSize: 16,
    marginTop: 10,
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
    backgroundColor: "#FFF",
    borderRadius: 10,
    padding: 10,
  },
  graphBarContainer: {
    alignItems: "center",
    width: "12%",
  },
  graphBar: {
    width: "80%",
    backgroundColor: "#64C23D",
    borderRadius: 5,
  },
  graphBarLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 5,
  },
  graphLabel: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginTop: 10,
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
