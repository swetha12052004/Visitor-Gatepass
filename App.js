import React, { useState, useEffect } from "react";
import { TouchableOpacity, Text, Modal, View, Button, StyleSheet }
from "react-native";
import { NavigationContainer, useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import HomeScreen from "./HomeScreen";
import InvoiceScreen from "./invoice";
import { CameraView, useCameraPermissions } from "expo-camera";
import ActiveVisitorsScreen from "./ActivatorVisitorsScreen";
import HistoryScreen from "./HistoryScreen";
import API_URL from "./config/api";
const Stack = createNativeStackNavigator();
function ThreeDotMenu({ visible, setVisible }) {
  const navigation = useNavigation();
  return (
    <Modal transparent visible={visible} animationType="none">
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={() => setVisible(false)}
      >
        <View style={styles.menuBox}>
          <Button
            title="Home"
            onPress={() => {
              setVisible(false);
              navigation.navigate("Home");
            }}
          />
          <Button
            title="Active Visitors"
            onPress={() => {
              setVisible(false);
              navigation.navigate("ActiveVisitors");
            }}
          />
          <Button
            title="Visitor History"
            onPress={() => {
              setVisible(false);
              navigation.navigate("History");
            }}
          />
          <Button
            title="Invoice"
            onPress={() => {
              setVisible(false);
              navigation.navigate("Invoice");
            }}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );
}


export default function App() {
  const [visitors, setVisitors] = useState([]);
  const [history, setHistory] = useState([]);
  const [menuVisible, setMenuVisible] = useState(false);

  // Step state will be managed inside HomeScreen
  const [homeStep, setHomeStep] = useState(1);

  const refreshAllVisitors = () => {
  fetchActiveVisitors();
  fetchVisitorHistory();
};


const fetchActiveVisitors = async () => {
  try {
    const res = await fetch(`${API_URL}/api/visitors/active`);
    const data = await res.json();
    setVisitors(data);
  } catch (err) {
    console.error("Failed to load active visitors", err);
  }
};
const fetchVisitorHistory = async () => {
  try {
    const res = await fetch(`${API_URL}/api/visitors/history`);
    const data = await res.json();
    setHistory(data);
  } catch (err) {
    console.error("Failed to load history", err);
  }
};
  return (
    <NavigationContainer>
      <Stack.Navigator>
        {/* HOME */}
        <Stack.Screen
          name="Home"
          options={{
            title: "Security Access Control",
 headerLeft: () => {
  if (homeStep === 2) {
    return (
      <TouchableOpacity
        onPress={() => setHomeStep(1)}
        style={{
          paddingHorizontal: 18,
          paddingVertical: 12,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 30, fontWeight: "bold" }}>←</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={() => setMenuVisible(true)}
      hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
      style={{
        paddingHorizontal: 18,
        paddingVertical: 12,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text style={{ fontSize: 26 }}>⋮</Text>
    </TouchableOpacity>
  );
},
          }}
        >
          {(props) => (
            <HomeScreen
              {...props}
              visitors={visitors}
              setVisitors={setVisitors}
              history={history}
              setHistory={setHistory}
              menuVisible={menuVisible}
              setMenuVisible={setMenuVisible}
              step={homeStep}
              setStep={setHomeStep} // pass step setter
            />
          )}
        </Stack.Screen>

        {/* ACTIVE VISITORS */}
        <Stack.Screen name="ActiveVisitors" options={{ title: "Active Visitors" }}>
          {(props) => (
            <ActiveVisitorsScreen
              {...props}
              visitors={visitors}
              setVisitors={setVisitors}
              history={history}
              setHistory={setHistory}
            />
          )}
        </Stack.Screen>

        {/* HISTORY */}
        <Stack.Screen name="History" options={{ title: "Visitor History" }}>
          {(props) => <HistoryScreen {...props} history={history} />}
        </Stack.Screen>
        <Stack.Screen
      name="Invoice"
      component={InvoiceScreen}
      options={{ title: "Invoice Entry" }}
    />
      </Stack.Navigator>
      {/* MENU */}
      <ThreeDotMenu visible={menuVisible} setVisible={setMenuVisible} />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.1)",
    justifyContent: "flex-start",
    alignItems: "flex-start",
    paddingTop: 70,
    paddingLeft: 15,
  },
  menuBox: {
    backgroundColor: "#fff",
    padding: 10,
    width: 180,
    borderRadius: 10,
    elevation: 6,
  },
});
