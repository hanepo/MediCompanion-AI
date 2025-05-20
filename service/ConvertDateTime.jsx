import moment from "moment";

export const formatDate = (timestamp) => {
  return new Date(timestamp).setHours(0, 0, 0, 0);
};

export const formatDateForText = (date) => {
  return moment(date).format("LL");
};

export const formatTime = (timeStamp) => {
  // Corrected: timeStamp (lowercase 't')
  const date = new Date(timeStamp); // Corrected: timeStamp (lowercase 't')
  const timeString = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return timeString; // 9.00 AM
};
