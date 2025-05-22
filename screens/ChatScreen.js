import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from "react-native";
import globalStyles from "../StyleFolder/stylesheet";
import Markdown from "react-native-markdown-display";

import Constants from "expo-constants";
import Colors from "../constants/Colors"; // Assuming Colors.PRIMARY is defined here
import { Image } from "react-native";
const logo = require("../assets/appbar-logo.png");
const profileIcon = require("../assets/profile.png");

// --- Constants.expoConfig.extra Debug ---
console.log("--- Constants.expoConfig.extra Debug ---");
console.log("Entire extra object:", Constants.expoConfig.extra);
console.log(
  "openRouterApiKey from extra:",
  Constants.expoConfig.extra?.openRouterApiKey
);
console.log("yourSiteUrl from extra:", Constants.expoConfig.extra?.yourSiteUrl);
console.log(
  "yourSiteName from extra:",
  Constants.expoConfig.extra?.yourSiteName
);
console.log("---------------------------------------");
// --- END DEBUG LOGS ---

// Ensure these are correctly populated from your app.json (or .env if you set that up)
const OPENROUTER_API_KEY = Constants.expoConfig.extra?.openRouterApiKey;
const OPENROUTER_SITE_URL = Constants.expoConfig.extra?.yourSiteUrl;
const OPENROUTER_SITE_NAME = Constants.expoConfig.extra?.yourSiteName;

// Sample Chat Data
const initialMessages = [
  {
    id: 1,
    text: "Hi! I'm your medication assistant. How can I help you today?",
    sender: "bot",
  },
];

const ChatbotScreen = ({ navigation }) => {
  // Added navigation prop for app bar
  const [messages, setMessages] = useState(initialMessages);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef(null);

  useEffect(() => {
    // Scroll to end when new messages arrive, with a slight delay for render
    if (messages.length > initialMessages.length || messages.length === 1) {
      // Also scroll for the very first bot message
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const getAIResponse = async (userMessagesHistory) => {
    const apiUrl = "https://openrouter.ai/api/v1/chat/completions";

    // --- API Call Debug ---
    console.log("--- API Call Debug ---");
    console.log(
      "API Key being sent:",
      OPENROUTER_API_KEY
        ? OPENROUTER_API_KEY.substring(0, 10) + "..."
        : "API Key is empty!"
    );
    console.log("Authorization Header:", `Bearer ${OPENROUTER_API_KEY}`);
    console.log("HTTP-Referer Header:", OPENROUTER_SITE_URL);
    console.log("X-Title Header:", OPENROUTER_SITE_NAME);
    console.log(
      "Messages being sent:",
      JSON.stringify(
        [
          {
            role: "system",
            content:
              "You are a concise, helpful, and direct medication and health assistant. Your sole purpose is to provide factual information related to health, medications, common medical conditions, and general wellness. If a question falls outside the scope of health, medicine, or general wellness, politely state that you cannot answer non-medical questions and offer to help with a health-related query instead. Do not engage in any non-medical conversations. Do not include any internal thought processes, planning, or self-correction. Answer directly and professionally, and keep responses brief and to the point. Do not add disclaimers or conversational filler. Always answer directly.",
          },
          ...userMessagesHistory,
        ].slice(-5) // Log last 5 messages for brevity, including the system message
      )
    );
    console.log("----------------------");
    // --- END DEBUG LOGS ---

    if (!OPENROUTER_API_KEY) {
      Alert.alert(
        "Configuration Error",
        "API Key is missing. Please check your .env and app.json configuration."
      );
      return "Bot is not configured. Please contact support.";
    }

    try {
      const messagesForApi = [
        {
          role: "system",
          content:
            "You are a concise, helpful, and direct medication and health assistant. Your sole purpose is to provide factual information related to health, medications, common medical conditions, and general wellness. If a question falls outside the scope of health, medicine, or general wellness, politely state that you cannot answer non-medical questions and offer to help with a health-related query instead. Do not engage in any non-medical conversations. Do not include any internal thought processes, planning, or self-correction. Answer directly and professionally, and keep responses brief and to the point. Do not add disclaimers or conversational filler. Always answer directly.",
        },
        ...userMessagesHistory,
      ];

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "HTTP-Referer": OPENROUTER_SITE_URL,
          "X-Title": OPENROUTER_SITE_NAME,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "deepseek/deepseek-r1-distill-qwen-32b:free",
          messages: messagesForApi,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("OpenRouter API error:", errorData);
        throw new Error(
          `API Error: ${response.status} ${response.statusText} - ${
            errorData.message || JSON.stringify(errorData)
          }`
        );
      }

      const data = await response.json();
      // --- Full OpenRouter API Response Data ---
      console.log("--- Full OpenRouter API Response Data ---");
      console.log(JSON.stringify(data, null, 2));
      console.log("-----------------------------------------");
      // --- END NEW DEBUG LOG ---

      if (
        data.choices &&
        data.choices.length > 0 &&
        data.choices[0].message &&
        data.choices[0].message.content
      ) {
        return data.choices[0].message.content.trim();
      } else {
        console.warn(
          "AI response content was empty or structured unexpectedly:",
          data
        );
        return "I couldn't generate a response. Please try asking something else.";
      }
    } catch (error) {
      console.error("Error fetching AI response:", error);
      Alert.alert(
        "API Error",
        "Failed to get response from AI. Please try again later."
      );
      return "I'm having trouble connecting right now. Please try again in a moment.";
    }
  };

  const handleSendMessage = async () => {
    if (inputText.trim() === "") return;

    const currentUserMessage = {
      id: messages.length + 1,
      text: inputText,
      sender: "user",
    };

    setMessages((prevMessages) => [...prevMessages, currentUserMessage]);
    setInputText("");
    setIsTyping(true);

    const historyForApi = messages.map((msg) => ({
      role: msg.sender === "user" ? "user" : "assistant",
      content: msg.text,
    }));
    historyForApi.push({ role: "user", content: currentUserMessage.text });

    try {
      const botResponseText = await getAIResponse(historyForApi);
      const botMessage = {
        id: messages.length + 2,
        text: botResponseText,
        sender: "bot",
      };
      setMessages((prevMessages) => [...prevMessages, botMessage]);
    } catch (error) {
      console.error("Error processing message:", error);
    } finally {
      setIsTyping(false);
    }
  };

  const renderChatBubble = ({ item }) => (
    <View
      style={[
        styles.chatBubble,
        item.sender === "user" ? styles.userBubble : styles.botBubble,
      ]}
    >
      {item.sender === "bot" ? ( // <--- Conditional rendering for bot messages
        <Markdown style={botMarkdownStyles}>{item.text}</Markdown> // <--- Use Markdown for bot messages
      ) : (
        <Text style={styles.userChatText}>{item.text}</Text>
      )}
    </View>
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: "#F5F8FC" }}
    >
      {/* App Bar */}
      {/* Ensure `navigation` prop is passed to ChatbotScreen if you're using it */}
      <View style={globalStyles.appBar}>
        <Image source={logo} style={globalStyles.logo} />
        {/* Make sure navigation.navigate('UserProfile') is accessible */}
        <TouchableOpacity onPress={() => navigation.navigate("UserProfile")}>
          <Image source={profileIcon} style={globalStyles.profileIcon} />
        </TouchableOpacity>
      </View>

      {/* Main content area wrapped by KeyboardAvoidingView */}
      <KeyboardAvoidingView
        style={styles.container} // This container now takes up the remaining space
        behavior={Platform.OS === "ios" ? "padding" : "height"} // 'padding' for iOS, 'height' for Android
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0} // Adjust this if needed, 0 is often a good start
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderChatBubble}
          keyExtractor={(item, index) =>
            item.id ? item.id.toString() : index.toString()
          }
          contentContainerStyle={styles.chatContainer}
          // onLayout might not be needed for scrollToEnd if messages update correctly
          // but if you keep it, ensure it's not fighting with animated scroll
          // onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
        />

        {isTyping && (
          <View style={styles.typingIndicatorContainer}>
            <ActivityIndicator size="small" color={Colors.PRIMARY} />
            <Text style={styles.typingIndicatorText}>Bot is typing...</Text>
          </View>
        )}

        {/* Input container moved directly here */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type your message..."
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={handleSendMessage}
            returnKeyType="send"
            editable={!isTyping}
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleSendMessage}
            disabled={isTyping || inputText.trim() === ""}
          >
            {isTyping ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.sendButtonText}>Send</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const botMarkdownStyles = StyleSheet.create({
  // This applies the general text style to all paragraphs/text
  body: {
    fontSize: 16,
    color: "#333",
  },
  // This specifically targets bold text within the markdown
  strong: {
    fontWeight: "bold",
    color: "#333", // Ensure the color is still readable
  },
  // You might want to style other elements too, e.g., italic:
  // em: {
  //   fontStyle: 'italic',
  //   color: '#333',
  // },
  // And to ensure the default background color is transparent
  text: {
    // Targets all text elements inside Markdown
    color: "#333",
  },
});

// ... (your existing styles)
const styles = StyleSheet.create({
  container: {
    flex: 1, // Make sure this takes up all available space
    backgroundColor: "#F5F8FC",
  },
  chatContainer: {
    padding: 20,
    paddingBottom: 50, // Give some padding at the bottom for the last message
    // flexGrow: 1, // Important for FlatList to grow and push content to top
  },
  chatBubble: {
    maxWidth: "80%",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: Colors.PRIMARY,
  },
  botBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  userChatText: {
    fontSize: 16,
    color: "#FFF",
  },
  botChatText: {
    fontSize: 16,
    color: "#333",
  },
  // Removed keyboardAvoidingContainer style as it's now applied to the main container
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#E0EAE4",
  },
  input: {
    flex: 1,
    padding: 10,
    backgroundColor: "#FFF",
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    minHeight: 40,
    paddingHorizontal: 15,
  },
  sendButton: {
    marginLeft: 10,
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: Colors.PRIMARY,
    borderRadius: 25,
    minWidth: 70,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  typingIndicatorContainer: {
    flexDirection: "row",
    alignSelf: "flex-start",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 10,
    padding: 10,
    marginLeft: 20,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  typingIndicatorText: {
    marginLeft: 5,
    fontSize: 14,
    color: Colors.PRIMARY,
  },
});

export default ChatbotScreen;
