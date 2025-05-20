import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  TextInput,
  Animated,
  Easing,
} from "react-native";
import globalStyles from "../StyleFolder/stylesheet";
import * as Animatable from "react-native-animatable";
import { PieChart } from "react-native-chart-kit";

const headerImage = require("../assets/profile.png");
const medicationIcon = require("../assets/medicine.png");
const waterIcon = require("../assets/water.png");
const trophyIcon = require("../assets/trophy.png");

// Sample Goals Data
const goalsData = [
  {
    id: 1,
    title: "Take Medication On Time",
    progress: 80,
    deadline: "2025-04-01",
    image: medicationIcon,
    category: "health",
  },
  {
    id: 2,
    title: "Drink 8 Glasses of Water",
    progress: 60,
    deadline: "2025-04-05",
    image: waterIcon,
    category: "hydration",
  },
];

// AI Suggestions based on categories
const aiSuggestions = [
  "Daily 30-minute walk",
  "8 hours of sleep",
  "Meditation 10 mins/day",
  "Limit screen time before bed",
  "Weekly meal planning",
];

const GoalsScreen = () => {
  const [goals, setGoals] = useState(goalsData);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedProgress, setEditedProgress] = useState("");
  const [editedDeadline, setEditedDeadline] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [showReward, setShowReward] = useState(false);
  const [rewardMessage, setRewardMessage] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [pulseAnim] = useState(new Animated.Value(1));

  // Open Edit Modal
  const openEditModal = (goal) => {
    setSelectedGoal(goal);
    setEditedTitle(goal.title);
    setEditedProgress(goal.progress.toString());
    setEditedDeadline(goal.deadline);
    setModalVisible(true);
  };

  // Save Changes
  const saveChanges = () => {
    const newProgress = parseInt(editedProgress);
    setGoals((prevGoals) =>
      prevGoals.map((goal) =>
        goal.id === selectedGoal.id
          ? {
              ...goal,
              title: editedTitle,
              progress: newProgress,
              deadline: editedDeadline,
            }
          : goal
      )
    );

    // Check if progress reached 100%
    if (newProgress === 100) {
      showCompletionReward(selectedGoal.title);
    }

    setModalVisible(false);
  };

  // Show completion reward
  const showCompletionReward = (goalTitle) => {
    const messages = [
      `Amazing! You completed "${goalTitle}"! 🎉`,
      `Goal crushed! "${goalTitle}" done! 💪`,
      `Success! "${goalTitle}" achieved! 🏆`,
      `You did it! "${goalTitle}" completed! ✨`,
    ];
    setRewardMessage(messages[Math.floor(Math.random() * messages.length)]);
    setShowReward(true);

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 500,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 3 }
    ).start();

    setTimeout(() => setShowReward(false), 3000);
  };

  // Handle Delete Goal with confirmation
  const handleDeleteGoal = (goalId) => {
    setDeleteConfirmation(goalId);
  };

  const confirmDelete = () => {
    setGoals(goals.filter((goal) => goal.id !== deleteConfirmation));
    setDeleteConfirmation(null);
  };

  const cancelDelete = () => {
    setDeleteConfirmation(null);
  };

  // Add new goal from AI suggestion
  const addAISuggestion = (suggestion) => {
    const newGoal = {
      id: Math.max(...goals.map((g) => g.id)) + 1,
      title: suggestion,
      progress: 0,
      deadline: "2025-04-30",
      image: medicationIcon, // default icon
      category: "general",
    };
    setGoals([...goals, newGoal]);
    setShowSuggestions(false);
  };

  // Replace the chartData generation with this:
  const chartData = goals.map((goal) => {
    // Predefined array of valid colors
    const colors = [
      "#FF6384",
      "#36A2EB",
      "#FFCE56",
      "#4BC0C0",
      "#9966FF",
      "#FF9F40",
      "#8AC249",
      "#EA5F89",
      "#00BFFF",
      "#FFA07A",
    ];

    return {
      name: goal.title,
      progress: goal.progress,
      color: colors[Math.floor(Math.random() * colors.length)],
      legendFontColor: "#7F7F7F",
      legendFontSize: 12,
    };
  });

  return (
    <View style={{ flex: 1, backgroundColor: "#F5F8FC" }}>
      <AppBar />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.header}>🎯 Your Health Goals</Text>

        {/* Progress Visualization */}
        <View style={styles.chartContainer}>
          <Text style={styles.sectionHeader}>Your Progress Overview</Text>
          {goals.length > 0 ? (
            <PieChart
              data={chartData}
              width={300}
              height={150}
              chartConfig={{
                backgroundColor: "#ffffff",
                backgroundGradientFrom: "#ffffff",
                backgroundGradientTo: "#ffffff",
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="progress"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          ) : (
            <Text style={styles.noDataText}>No goals to display</Text>
          )}
        </View>

        {/* AI Suggestions Button */}
        <TouchableOpacity
          style={styles.aiButton}
          onPress={() => setShowSuggestions(!showSuggestions)}
        >
          <Text style={styles.aiButtonText}>
            {showSuggestions
              ? "Hide AI Suggestions"
              : "Get AI Goal Suggestions"}
          </Text>
        </TouchableOpacity>

        {/* AI Suggestions List */}
        {showSuggestions && (
          <Animatable.View
            animation="fadeIn"
            style={styles.suggestionsContainer}
          >
            <Text style={styles.sectionHeader}>AI-Powered Suggestions</Text>
            {aiSuggestions.map((suggestion, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionItem}
                onPress={() => addAISuggestion(suggestion)}
              >
                <Text style={styles.suggestionText}>✨ {suggestion}</Text>
              </TouchableOpacity>
            ))}
          </Animatable.View>
        )}

        {/* Goal List */}
        {goals.map((goal) => (
          <Animatable.View
            key={goal.id}
            style={styles.goalCard}
            animation="fadeInUp"
            duration={500}
          >
            {/* Goal Info Row */}
            <View style={styles.goalRow}>
              <Image source={goal.image} style={styles.goalImage} />
              <View style={styles.titleContainer}>
                <Text style={styles.goalTitle}>{goal.title}</Text>
                <Text style={styles.goalCategory}>{goal.category}</Text>
              </View>
              <View style={styles.buttonsContainer}>
                <TouchableOpacity
                  onPress={() => openEditModal(goal)}
                  style={styles.editButton}
                >
                  <Text style={styles.editText}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDeleteGoal(goal.id)}
                  style={styles.deleteButton}
                >
                  <Text style={styles.deleteText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressBar}>
              <View
                style={{
                  width: `${goal.progress}%`,
                  height: "100%",
                  backgroundColor: "#64C23D",
                  borderRadius: 10,
                }}
              />
            </View>
            <Text style={styles.progressText}>{goal.progress}% Completed</Text>
            <Text style={styles.deadlineText}>
              🎯 Deadline: {goal.deadline}
            </Text>
          </Animatable.View>
        ))}

        {/* Delete Confirmation Modal */}
        <Modal
          visible={deleteConfirmation !== null}
          animationType="slide"
          transparent
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalHeader}>Confirm Deletion</Text>
              <Text style={styles.confirmationText}>
                Are you sure you want to delete this goal?
              </Text>
              <View style={styles.confirmationButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={cancelDelete}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={confirmDelete}
                >
                  <Text style={styles.confirmText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Edit Goal Modal */}
        <Modal visible={modalVisible} animationType="slide" transparent>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalHeader}>Edit Goal</Text>
              <TextInput
                style={styles.input}
                value={editedTitle}
                onChangeText={setEditedTitle}
                placeholder="Goal title"
              />
              <TextInput
                style={styles.input}
                value={editedProgress}
                onChangeText={setEditedProgress}
                keyboardType="numeric"
                placeholder="Progress (0-100)"
              />
              <TextInput
                style={styles.input}
                value={editedDeadline}
                onChangeText={setEditedDeadline}
                placeholder="Deadline (YYYY-MM-DD)"
              />
              <TouchableOpacity style={styles.saveButton} onPress={saveChanges}>
                <Text style={styles.saveText}>Save Changes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Goal Completion Reward */}
        {showReward && (
          <Animated.View
            style={[
              styles.rewardContainer,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <Image source={trophyIcon} style={styles.trophyIcon} />
            <Text style={styles.rewardText}>{rewardMessage}</Text>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
};

const AppBar = () => (
  <View style={globalStyles.appBar}>
    <Text style={globalStyles.appBarTitle}>Goals</Text>
    <Image source={headerImage} style={globalStyles.profileIcon} />
  </View>
);

export default GoalsScreen;

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#377D22",
    textAlign: "center",
    marginBottom: 20,
  },
  goalCard: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  titleContainer: {
    flex: 1,
    marginLeft: 10,
  },
  buttonsContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  goalImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  goalCategory: {
    fontSize: 12,
    color: "#888",
    marginTop: 2,
  },
  editButton: {
    padding: 8,
    marginRight: 5,
    backgroundColor: "#F0F0F0",
    borderRadius: 15,
  },
  editText: { fontSize: 16 },
  deleteButton: {
    backgroundColor: "#FF6B6B",
    borderRadius: 15,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: {
    fontSize: 16,
    color: "#FFF",
  },
  progressBar: {
    height: 12,
    backgroundColor: "#D6EFD1",
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 5,
  },
  progressText: {
    fontSize: 16,
    color: "#555",
    marginTop: 5,
  },
  deadlineText: {
    fontSize: 14,
    color: "#777",
    marginTop: 5,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 15,
    width: 300,
    alignItems: "center",
  },
  modalHeader: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 10,
  },
  confirmationText: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 20,
  },
  confirmationButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#CCC",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  saveButton: {
    backgroundColor: "#64C23D",
    padding: 12,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginBottom: 10,
  },
  saveText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: "#D9534F",
    padding: 12,
    borderRadius: 10,
    width: "48%",
    alignItems: "center",
  },
  confirmButton: {
    backgroundColor: "#64C23D",
    padding: 12,
    borderRadius: 10,
    width: "48%",
    alignItems: "center",
  },
  cancelText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  confirmText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  rewardContainer: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFD700",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  rewardText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
    marginTop: 10,
  },
  trophyIcon: {
    width: 50,
    height: 50,
  },
  chartContainer: {
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 15,
    marginBottom: 15,
    alignItems: "center",
  },
  noDataText: {
    textAlign: "center",
    color: "#888",
    marginVertical: 20,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#377D22",
    marginBottom: 10,
  },
  aiButton: {
    backgroundColor: "#4285F4",
    padding: 12,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: "center",
  },
  aiButtonText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  suggestionsContainer: {
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 15,
    marginBottom: 15,
  },
  suggestionItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  suggestionText: {
    fontSize: 16,
    color: "#333",
  },
});
