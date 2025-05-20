import { StyleSheet } from "react-native";
import Colors from "../constants/Colors";

const globalStyles = StyleSheet.create({
  // App Bar
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "white",
    paddingTop: 40,
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  logo: {
    width: 67.6,
    height: 50.7,
    resizeMode: "contain",
  },
  appBarTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: Colors.PRIMARY,
  },
  profileIcon: {
    width: 53.6,
    height: 55.1,
    borderRadius: 20,
    resizeMode: "contain",
  },

  //Banner
});

export default globalStyles;
