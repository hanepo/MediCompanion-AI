import { StyleSheet } from "react-native";

const globalStyles = StyleSheet.create({
  // App Bar
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "white",
    paddingTop: 60,
    paddingHorizontal: 15,
    paddingBottom: 15,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  logo: {
    width: 40,
    height: 40,
  },
  appBarTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  profileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },

  //Banner
});

export default globalStyles;
