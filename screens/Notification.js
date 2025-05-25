import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Image,
  ActivityIndicator,
} from "react-native";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  deleteDoc, // For deleting invitations
  getDoc, // For fetching caregiver details
  onSnapshot, // For real-time updates
  writeBatch, // For atomic updates when accepting
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig"; // Ensure Firebase is properly configured
import globalStyles from "../StyleFolder/stylesheet"; // Assuming you have this stylesheet
import { useFocusEffect } from "@react-navigation/native"; // To refetch when screen is focused

const headerImage = require("../assets/profile.png"); // Assuming a generic profile icon for the app bar

const NotificationScreen = ({ navigation }) => {
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const caregiverInfoCache = useRef({}); // Cache for caregiver names/emails

  // Function to fetch caregiver details (name/email) for display
  const fetchCaregiverDetails = async (caregiverId, caregiverEmail) => {
    if (caregiverInfoCache.current[caregiverId]) {
      return caregiverInfoCache.current[caregiverId];
    }

    try {
      const caregiverDocRef = doc(db, "caregivers", caregiverId);
      const caregiverDocSnap = await getDoc(caregiverDocRef);

      let name = caregiverEmail; // Default to email if no name found
      if (caregiverDocSnap.exists() && caregiverDocSnap.data().name) {
        name = caregiverDocSnap.data().name; // Assuming 'name' field exists in caregiver profile
      }
      caregiverInfoCache.current[caregiverId] = name;
      return name;
    } catch (error) {
      console.error("Error fetching caregiver details:", error);
      return caregiverEmail; // Fallback to email on error
    }
  };

  // Fetch pending invitations for the current patient
  const fetchPendingInvitations = () => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return () => {}; // Return empty unsubscribe if no user
    }

    const invitationsRef = collection(
      db,
      "users",
      user.uid,
      "pendingCaregiverInvitations"
    );
    const q = query(invitationsRef, where("status", "==", "pending"));

    const unsubscribe = onSnapshot(
      q,
      async (querySnapshot) => {
        setLoading(true);
        const invitesPromises = querySnapshot.docs.map(async (docSnap) => {
          const data = docSnap.data();
          const caregiverName = await fetchCaregiverDetails(
            data.caregiverId,
            data.caregiverEmail
          );
          return {
            id: docSnap.id,
            ...data,
            caregiverName: caregiverName,
          };
        });
        const fetchedInvitations = await Promise.all(invitesPromises);
        setPendingInvitations(fetchedInvitations);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching pending invitations:", error);
        Alert.alert("Error", "Failed to load invitations.");
        setLoading(false);
      }
    );

    return unsubscribe; // Return the unsubscribe function
  };

  // Use useFocusEffect to ensure invitations are fetched when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      const unsubscribe = fetchPendingInvitations();
      return () => unsubscribe(); // Cleanup on blur
    }, [])
  );

  // Handle accepting an invitation
  const handleAcceptInvitation = async (invitation) => {
    const user = auth.currentUser; // This is the patient
    if (!user) {
      Alert.alert("Error", "User not authenticated.");
      return;
    }

    setLoading(true);
    try {
      const batch = writeBatch(db); // Use a batch for atomic updates

      // 1. Link patient to caregiver (in caregiver's subcollection)
      const caregiverPatientsRef = doc(
        db,
        "caregivers",
        invitation.caregiverId,
        "patients",
        user.uid
      );
      batch.set(caregiverPatientsRef, {
        linkedAt: new Date().toISOString(),
        // You might copy some patient data here if needed for caregiver's quick view
      });

      // 2. Link caregiver to patient (in patient's subcollection)
      const patientCaregiversRef = doc(
        db,
        "users",
        user.uid,
        "caregivers",
        invitation.caregiverId
      );
      batch.set(patientCaregiversRef, {
        linkedAt: new Date().toISOString(),
        caregiverName: invitation.caregiverName, // Store caregiver's name for patient's view
        caregiverEmail: invitation.caregiverEmail,
      });

      // 3. Delete the invitation document (or update status to 'accepted')
      const invitationDocRef = doc(
        db,
        "users",
        user.uid,
        "pendingCaregiverInvitations",
        invitation.id
      );
      batch.delete(invitationDocRef); // Deleting is cleaner if status history isn't critical

      await batch.commit(); // Commit all batch operations

      Alert.alert(
        "Success",
        `You are now linked with ${invitation.caregiverName}.`
      );
      // The onSnapshot listener will automatically update the list
    } catch (error) {
      console.error("Error accepting invitation:", error);
      Alert.alert("Error", "Failed to accept invitation: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle rejecting an invitation
  const handleRejectInvitation = async (invitation) => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "User not authenticated.");
      return;
    }

    setLoading(true);
    try {
      const invitationDocRef = doc(
        db,
        "users",
        user.uid,
        "pendingCaregiverInvitations",
        invitation.id
      );
      await deleteDoc(invitationDocRef); // Delete the invitation

      Alert.alert(
        "Rejected",
        `You have rejected the invitation from ${invitation.caregiverName}.`
      );
      // The onSnapshot listener will automatically update the list
    } catch (error) {
      console.error("Error rejecting invitation:", error);
      Alert.alert("Error", "Failed to reject invitation: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Render each invitation item
  const renderInvitationItem = ({ item }) => (
    <View style={styles.invitationCard}>
      <Text style={styles.invitationMessage}>
        <Text style={styles.caregiverName}>{item.caregiverName}</Text> has
        invited you to connect as a caregiver.
      </Text>
      <View style={styles.invitationActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.acceptButton]}
          onPress={() => handleAcceptInvitation(item)}
          disabled={loading}
        >
          <Text style={styles.actionButtonText}>Accept</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.rejectButton]}
          onPress={() => handleRejectInvitation(item)}
          disabled={loading}
        >
          <Text style={styles.actionButtonText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#F5F8FC" }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.sectionTitle}>Caregiver Invitations</Text>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#2E7D32"
            style={styles.loadingIndicator}
          />
        ) : pendingInvitations.length > 0 ? (
          <FlatList
            data={pendingInvitations}
            renderItem={renderInvitationItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false} // Disable FlatList scrolling inside ScrollView
            ListEmptyComponent={() => (
              <Text style={styles.noInvitationsText}>
                No pending caregiver invitations.
              </Text>
            )}
          />
        ) : (
          <Text style={styles.noInvitationsText}>
            No pending caregiver invitations.
          </Text>
        )}

        {/* You can add other types of notifications here later if needed */}
        <Text style={styles.sectionTitle}>Other Notifications</Text>
        <Text style={styles.noOtherNotificationsText}>
          No other notifications at the moment.
        </Text>
      </ScrollView>
    </View>
  );
};

export default NotificationScreen;

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#F5F8FC",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 15,
    marginTop: 10,
  },
  invitationCard: {
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  invitationMessage: {
    fontSize: 16,
    color: "#333",
    marginBottom: 10,
  },
  caregiverName: {
    fontWeight: "bold",
    color: "#2E7D32",
  },
  invitationActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 10,
  },
  actionButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 100,
  },
  actionButtonText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  acceptButton: {
    backgroundColor: "#2E7D32", // Green for accept
  },
  rejectButton: {
    backgroundColor: "#FF5252", // Red for reject
  },
  noInvitationsText: {
    textAlign: "center",
    color: "#888",
    fontSize: 15,
    marginTop: 10,
    marginBottom: 20,
    fontStyle: "italic",
  },
  noOtherNotificationsText: {
    textAlign: "center",
    color: "#888",
    fontSize: 15,
    marginTop: 10,
    marginBottom: 20,
    fontStyle: "italic",
  },
  loadingIndicator: {
    marginTop: 20,
    marginBottom: 20,
  },
});
