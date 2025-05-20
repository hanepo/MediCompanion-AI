// constants/Options.js
import tablet from "../assets/tablet.png";
import capsule from "../assets/capsule.png";
import drop from "../assets/drop.png";
import syrup_ml from "../assets/syrup(ml).png"; // Make sure to import them here too
import syrup_spoon from "../assets/syrup(spoon).png";
import injection from "../assets/injection.png";

export const TypeList = [
  {
    name: "Tablet",
    icon: tablet, // Use the imported image variable
  },
  {
    name: "Capsules",
    icon: capsule,
  },
  {
    name: "Drops",
    icon: drop,
  },
  {
    name: "Syrup (ml)",
    icon: syrup_ml,
  },
  {
    name: "Syrup (spoon)",
    icon: syrup_spoon,
  },
  {
    name: "Injection",
    icon: injection,
  },
  {
    name: "Other",
    icon: tablet,
  },
];

export const WhenToTake = ["Before Eating", "After Eating"];