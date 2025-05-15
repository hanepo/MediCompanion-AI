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
} from "react-native";
import globalStyles from "../StyleFolder/stylesheet";

// Sample Chat Data
const initialMessages = [
  {
    id: 1,
    text: "Hi! I'm your medication assistant. How can I help you today?",
    sender: "bot",
  },
];

const ChatbotScreen = () => {
  const [messages, setMessages] = useState(initialMessages);
  const [inputText, setInputText] = useState("");
  const flatListRef = useRef(null);

  // Simulate AI response (replace with API integration)
  const getAIResponse = async (userMessage) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    let response =
      "I'm sorry, I didn't understand that. Can you please rephrase?";

    if (userMessage.toLowerCase().includes("paracetamol")) {
      response = "Paracetamol is used to relieve pain and reduce fever...";
    } else if (userMessage.toLowerCase().includes("miss a dose")) {
      response = "If you miss a dose, take it as soon as you remember...";
    }

    return response;
  };

  const handleSendMessage = async () => {
    if (inputText.trim() === "") return;

    const userMessage = {
      id: messages.length + 1,
      text: inputText,
      sender: "user",
    };
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setInputText("");

    const botResponse = await getAIResponse(inputText);
    const botMessage = {
      id: messages.length + 2,
      text: botResponse,
      sender: "bot",
    };
    setMessages((prevMessages) => [...prevMessages, botMessage]);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 500);
  };

  const renderChatBubble = ({ item }) => (
    <View
      style={[
        styles.chatBubble,
        item.sender === "user" ? styles.userBubble : styles.botBubble,
      ]}
    >
      <Text style={styles.chatText}>{item.text}</Text>
    </View>
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: "#F5F8FC" }}
    >
      <View style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.container}
        >
          {/* Chat List */}
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderChatBubble}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.chatContainer}
            onLayout={() =>
              flatListRef.current?.scrollToEnd({ animated: true })
            }
          />

          {/* Input Box */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Type your message..."
              value={inputText}
              onChangeText={setInputText}
            />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSendMessage}
            >
              <Text style={styles.sendButtonText}>Send</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FC",
  },
  chatContainer: {
    padding: 20,
  },
  chatBubble: {
    maxWidth: "80%",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: "#64C23D",
  },
  botBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  chatText: {
    fontSize: 16,
    color: "#333",
  },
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
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E0EAE4",
  },
  sendButton: {
    marginLeft: 10,
    padding: 10,
    backgroundColor: "#64C23D",
    borderRadius: 10,
  },
  sendButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default ChatbotScreen;
