import * as Notifications from "expo-notifications";
import moment from "moment"; // Ensure moment is imported

export async function scheduleMedicationNotification(medication) {
  const { firestoreId, name, time, date } = medication;

  if (!firestoreId || !name || !time || !date) {
    console.error(
      "Missing essential medication data for scheduling notification.",
      medication
    );
    return null;
  }

  // Parse the time string (e.g., "5:17 AM")
  const parsedTime = moment(time, "h:mm A");
  if (!parsedTime.isValid()) {
    console.error("Invalid time format:", time);
    return null;
  }

  // Parse the date string (e.g., "2025-05-22")
  const parsedDate = moment(date, "YYYY-MM-DD");
  if (!parsedDate.isValid()) {
    console.error("Invalid date format:", date);
    return null;
  }

  // CRITICAL CHANGE: Construct the triggerDateTime by combining the date
  // from parsedDate and the time from parsedTime.
  // We explicitly create a new moment from the date, then set the hour/minute.
  let triggerDateTime = moment(parsedDate) // Start with the parsed date (e.g., 2025-05-22 00:00:00)
    .hour(parsedTime.hour()) // Set hour from parsedTime (e.g., 5 AM)
    .minute(parsedTime.minute()) // Set minute from parsedTime (e.g., 17)
    .second(0)
    .millisecond(0);

  const now = moment(); // Get the current moment

  // --- DEBUGGING LOGS (keep these for now!) ---
  console.log("--- Notification Scheduling Debug ---");
  console.log("Medication Name:", name);
  console.log("Input Time:", time);
  console.log("Input Date:", date);
  console.log("Parsed Time (Moment):", parsedTime.format("HH:mm"));
  console.log("Parsed Date (Moment):", parsedDate.format("YYYY-MM-DD"));
  console.log(
    "Calculated triggerDateTime (Moment):",
    triggerDateTime.format("YYYY-MM-DD HH:mm:ss.SSS")
  );
  console.log("Current time (Moment):", now.format("YYYY-MM-DD HH:mm:ss.SSS"));
  console.log("Is triggerDateTime before now?", triggerDateTime.isBefore(now));
  console.log(
    "Is triggerDateTime same or after now?",
    triggerDateTime.isSameOrAfter(now)
  );
  console.log("Raw JS Date passed to trigger:", triggerDateTime.toDate()); // Add this for ultimate clarity
  // --- END DEBUGGING LOGS ---

  // Safety check: If the calculated trigger time is in the past, skip it.
  if (triggerDateTime.isBefore(now)) {
    console.warn(
      `Skipping notification for ${name} on ${date} at ${time} as it's in the past relative to ${now.format()}. Calculated trigger: ${triggerDateTime.format()}`
    );
    return null;
  }

  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Medication Reminder!",
        body: `It's time to take your ${name}.`,
        data: {
          medicationId: firestoreId,
          notificationType: "medication_reminder",
        },
        sound: "default", // or "default"
      },
      trigger: {
        date: triggerDateTime.toDate(), // The exact Date object for this ONE-TIME trigger
        repeats: false,
      },
    });

    console.log(
      `SUCCESS: Scheduled one-time notification for ${name} (ID: ${notificationId}) on ${triggerDateTime.format(
        "MMM D, h:mm A"
      )} (JS Date: ${triggerDateTime.toDate()})`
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

export async function cancelAllNotifications() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    console.log("All scheduled notifications cancelled.");
  } catch (error) {
    console.error("Failed to cancel all notifications:", error);
  }
}
