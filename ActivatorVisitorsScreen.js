// import React from "react";
// import {
//   View,
//   Text,
//   ScrollView,
//   StyleSheet,
//   TouchableOpacity,
//   Image,

// } from "react-native";
// import axios from "axios";          
// import API_URL from "./config/api";
// export default function ActiveVisitorsScreen({
//   visitors,
//   setVisitors,
//   history,
//   setHistory,
// }) {
  
//   const handleExit = async (visitor) => {
//   try {
//     // 1️⃣ Update outTime in DB
//     const res = await fetch(
//       `${API_URL}/api/visitors/exit/${visitor.mobile}`,
//       { method: "PUT" }
//     );
//     const data = await res.json();

//     // 2️⃣ Remove from active visitors
//     setVisitors(prev =>
//       prev.filter(v => v.mobile !== visitor.mobile)
//     );

//     // 3️⃣ REFRESH HISTORY FROM DB
//     const historyRes = await fetch(`${API_URL}/api/visitors/history`);
//     const historyData = await historyRes.json();
//     setHistory(historyData);

//   } catch (err) {
//     console.error("Exit failed", err);
//   }
// };
//   return (
//     <ScrollView contentContainerStyle={styles.container}>
//       <Text style={styles.heading}>Active Visitors</Text>

//       {visitors.length === 0 && (
//         <Text style={{ marginTop: 10 }}>No Active Visitors</Text>
//       )}

//       {visitors.map((v, i) => (
//         <View key={i} style={styles.card}>
//           {/* ✅ Row: Text on left, Photo on right */}
//           <View style={styles.row}>
//             {/* Left: Text */}
//             <View style={styles.textContainer}>
//               <Text>Visitor ID: {v.visitorId}</Text>
//               <Text>Transaction ID: {v.transactionId}</Text>
//               <Text>Name: {v.name}</Text>
//               <Text>Mobile: {v.mobile}</Text>
//               <Text>Address: {v.address}</Text>
//               <Text>Company: {v.company}</Text>
//               <Text>Department: {v.department}</Text>
//               <Text>Person To Meet: {v.personToMeet}</Text>
//               <Text>Purpose: {v.purpose}</Text>
//               <Text>Extra Members: {v.extraMembers}</Text>
//               <Text>Total People: {1 + v.extraMembers}</Text>
//               <Text>IN Time: {v.inTime}</Text>
//             </View>
//             <Image
//   source={{ uri: `${API_URL}/uploads/${v.photo}` }}
//   style={styles.photo}
// />
//           </View>

//           {/* ✅ EXIT BUTTON */}
//           <TouchableOpacity style={styles.exitBtn} onPress={() => handleExit(v)}>
//             <Text style={styles.exitText}>Exit</Text>
//           </TouchableOpacity>
//         </View>
//       ))}
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     padding: 20,
//     backgroundColor: "#f5f5f5",
//   },

//   heading: {
//     fontSize: 22,
//     fontWeight: "bold",
//     marginBottom: 10,
//   },

//   card: {
//     backgroundColor: "#fff",
//     padding: 12,
//     marginVertical: 8,
//     borderRadius: 8,
//     elevation: 3,
//   },

//   row: {
//     flexDirection: "row", // horizontal row
//     justifyContent: "space-between",
//   },

//   textContainer: {
//     flex: 1, // text takes remaining space
//     paddingRight: 10,
//   },

//   exitBtn: {
//     backgroundColor: "red",
//     padding: 10,
//     marginTop: 12,
//     borderRadius: 6,
//     alignItems: "center",
//   },

//   exitText: {
//     color: "white",
//     fontWeight: "bold",
//     fontSize: 16,
//   },

//   photo: {
//     width: 100,
//     height: 100,
//     borderRadius: 8,
//     resizeMode: "cover",
//   },
// });
import React from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from "react-native";
import axios from "axios";          
import API_URL from "./config/api";

export default function ActiveVisitorsScreen({
  visitors,
  setVisitors,
  history,
  setHistory,
}) {
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };
  const handleExit = async (visitor) => {
    Alert.alert(
      "Confirm Exit",
      `Are you sure you want to exit ${visitor.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Exit", 
          onPress: async () => {
            try {
              // 1️⃣ Update outTime in DB
              const res = await fetch(
                `${API_URL}/api/visitors/exit/${visitor.mobile}`,
                { 
                  method: "PUT",
                  headers: {
                    'Content-Type': 'application/json',
                  }
                }
              );
              
              const data = await res.json();

              if (!res.ok) {
                throw new Error(data.error || "Exit failed");
              }

              // 2️⃣ Remove from active visitors immediately
              setVisitors(prev =>
                prev.filter(v => v.mobile !== visitor.mobile)
              );

              // 3️⃣ REFRESH HISTORY FROM DB
              const historyRes = await fetch(`${API_URL}/api/visitors/history`);
              const historyData = await historyRes.json();
              setHistory(historyData);

              Alert.alert("Success", "Visitor exited successfully");

            } catch (err) {
              console.error("Exit failed", err);
              Alert.alert("Error", "Failed to exit visitor. Please try again.");
            }
          }
        }
      ]
    );
  };
  
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Active Visitors</Text>

      {visitors.length === 0 ? (
        <Text style={styles.noVisitorsText}>No Active Visitors</Text>
      ) : (
        visitors.map((v, i) => (
          <View key={`${v.mobile}-${i}`} style={styles.card}>
            {/* ✅ Row: Text on left, Photo on right */}
            <View style={styles.row}>
              {/* Left: Text */}
              <View style={styles.textContainer}>
                <Text style={styles.labelText}>Visitor ID: <Text style={styles.valueText}>{v.visitorId}</Text></Text>
                <Text style={styles.labelText}>Transaction ID: <Text style={styles.valueText}>{v.transactionId}</Text></Text>
                <Text style={styles.labelText}>Name: <Text style={styles.valueText}>{v.name}</Text></Text>
                <Text style={styles.labelText}>Mobile: <Text style={styles.valueText}>{v.mobile}</Text></Text>
                <Text style={styles.labelText}>Address: <Text style={styles.valueText}>{v.address}</Text></Text>
                <Text style={styles.labelText}>Company: <Text style={styles.valueText}>{v.company}</Text></Text>
                <Text style={styles.labelText}>Person To Meet: <Text style={styles.valueText}>{v.personToMeet}</Text></Text>
                <Text style={styles.labelText}>Department: <Text style={styles.valueText}>{v.department}</Text></Text>
                <Text style={styles.labelText}>Purpose: <Text style={styles.valueText}>{v.purpose}</Text></Text>
                <Text style={styles.labelText}>Extra Members: <Text style={styles.valueText}>{v.extraMembers}</Text></Text>
                <Text style={styles.labelText}>Total People: <Text style={styles.valueText}>{1 + v.extraMembers}</Text></Text>
                {/* <Text style={styles.labelText}>IN Time: <Text style={styles.valueText}>
                  {v.inTime ? new Date(v.inTime).toLocaleString() : 'N/A'}
                </Text></Text> */}
                <Text style={styles.labelText}>IN Time: <Text style={styles.valueText}>
                  {formatDateTime(v.inTime)}
                </Text></Text>
              </View>
              
              {/* Right: Photo */}
              <View style={styles.photoContainer}>
                {v.photo ? (
                  <Image
                    source={{ uri: `${API_URL}/uploads/${v.photo}` }}
                    style={styles.photo}
                  />
                ) : (
                  <View style={styles.noPhoto}>
                    <Text style={styles.noPhotoText}>No Photo</Text>
                  </View>
                )}
              </View>
            </View>

            {/* ✅ EXIT BUTTON */}
            <TouchableOpacity style={styles.exitBtn} onPress={() => handleExit(v)}>
              <Text style={styles.exitText}>Exit Visitor</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#f5f5f5",
    minHeight: '100%',
  },

  heading: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },

  noVisitorsText: {
    textAlign: "center",
    marginTop: 50,
    fontSize: 18,
    color: "#666",
    fontStyle: "italic",
  },

  card: {
    backgroundColor: "#fff",
    padding: 16,
    marginVertical: 10,
    borderRadius: 10,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  textContainer: {
    flex: 1,
    paddingRight: 15,
  },

  labelText: {
    fontSize: 14,
    color: "#555",
    marginBottom: 4,
  },

  valueText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },

  photoContainer: {
    justifyContent: "center",
    alignItems: "center",
  },

  photo: {
    width: 100,
    height: 120,
    borderRadius: 8,
    resizeMode: "cover",
  },

  noPhoto: {
    width: 100,
    height: 120,
    borderRadius: 8,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
  },

  noPhotoText: {
    color: "#888",
    fontSize: 12,
  },

  exitBtn: {
    backgroundColor: "#dc3545",
    padding: 12,
    marginTop: 15,
    borderRadius: 8,
    alignItems: "center",
  },

  exitText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});