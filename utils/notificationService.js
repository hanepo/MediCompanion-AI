import * as Notifications from "expo-notifications";
import moment from "moment";

/**
 * Schedules a local notification for a medication.
 * @param {object} medication - The medication object. Expected fields:
 * - `firestoreId`: (string) The unique ID of the medication document in Firestore.
 * - `name`: (string) The name of the medication (e.g., "Aspirin").
 * - `time`: (string) The time of day in "h:mm A" format (e.g., "10:30 AM").
 * - `repeatDaily`: (boolean, optional) If true, notification will repeat daily. Defaults to true.
 * @returns {Promise<string|null>} The notification ID if scheduled, or null if scheduling failed.
 */
export async function scheduleMedicationNotification(medication) {
  const { firestoreId, name, time, repeatDaily = true } = medication;

  // Validate essential fields
  if (!firestoreId || !name || !time) {
    console.error(
      "Missing essential medication data for scheduling notification.",
      medication
    );
    return null;
  }

  const medicationTime = moment(time, "h:mm A");
  const now = moment();

  // Calculate the next trigger date
  let triggerDate = moment().set({
    hour: medicationTime.hour(),
    minute: medicationTime.minute(),
    second: 0,
    millisecond: 0,
  });

  // If the scheduled time for today has already passed, schedule for tomorrow
  if (triggerDate.isBefore(now)) {
    triggerDate = triggerDate.add(1, "days");
  }

  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Medication Reminder!",
        body: `It's time to take your ${name}.`,
        data: {
          medicationId: firestoreId, // Pass the Firestore ID for easy lookup on tap
          notificationType: "medication_reminder", // Custom type for filtering/handling
        },
        sound: "default", // Use default sound
        // You can customize icon, subtitle, etc. here
      },
      trigger: {
        date: triggerDate.toDate(), // The exact Date object for the first trigger
        repeats: repeatDaily, // Set to true for daily repeat
      },
    });

    console.log(
      `Scheduled notification for ${name} (ID: ${notificationId}) at ${triggerDate.format(
        "MMM D, h:mm A"
      )}`
    );
    return notificationId;
  } catch (error) {
    console.error(
      "Failed to schedule notification for medication:",
      name,
      error
    );
    return null;
  }
}

/**
 * Cancels a scheduled notification.
 * @param {string|null} notificationId - The ID of the notification to cancel.
 * @returns {Promise<void>}
 */
export async function cancelMedicationNotification(notificationId) {
  if (notificationId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      console.log(`Cancelled notification with ID: ${notificationId}`);
    } catch (error) {
      console.error("Failed to cancel notification:", notificationId, error);
    }
  }
}

/**
 * Cancels all scheduled notifications. Use with caution!
 * @returns {Promise<void>}
 */
export async function cancelAllNotifications() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    console.log("All scheduled notifications cancelled.");
  } catch (error) {
    console.error("Failed to cancel all notifications:", error);
  }
}
