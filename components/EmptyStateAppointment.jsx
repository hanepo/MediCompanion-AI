import { Image, Text, TouchableOpacity, View, StyleSheet } from "react-native"; // Import StyleSheet
import Colors from "../constants/Colors";
import ConstantString from "../constants/ConstantString";

export default function EmptyStateAppointment({ navigation }) {
  // Accept navigation as a prop
  return (
    <View style={styles.emptyStateContainer}>
      <Image
        source={require("./../assets/empty-state-app.png")}
        style={styles.image}
      />
      <Text style={styles.title}>{ConstantString.NoAppointment}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyStateContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  image: {
    height: 70,
    width: 70,
    resizeMode: "contain",
  },
  title: {
    fontSize: 18,
    color: Colors.DARK_GRAY,
    textAlign: "center",
    fontWeight: "bold",
  },
  subText: {
    fontSize: 15,
    color: Colors.DARK_GRAY,
    textAlign: "center",
    marginTop: 20,
  },
  button: {
    backgroundColor: Colors.PRIMARY,
    padding: 15,
    borderRadius: 10,
    width: "100%",
    marginTop: 30,
  },
  buttonText: {
    textAlign: "center",
    fontSize: 17,
    color: "white",
  },
});
