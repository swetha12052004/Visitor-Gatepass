// import React, { useEffect, useState } from "react";
// import { ScrollView, View, Text, StyleSheet, Image } from "react-native";
// import axios from "axios";          
// import API_URL from "./config/api";


// // export default function HistoryScreen({ history }) {
// export default function HistoryScreen() {
//   const [history, setHistory] = useState([]);

//   useEffect(() => {
//     fetchHistory();
//   }, []);

//   const fetchHistory = async () => {
//     try {
//       const res = await axios.get(`${API_URL}/api/visitors/history`);
//       setHistory(res.data);
//     } catch (err) {
//       console.log("History fetch error:", err.message);
//     }
//   };
//   return (
//     <ScrollView contentContainerStyle={styles.container}>
//       {history.length === 0 && <Text>No Visitor History</Text>}

//       {history.map((v, i) => (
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
//               <Text>OUT Time: {v.outTime}</Text>
//             </View>

//             {/* Right: Photo */}
//             {v.photo && (
//               <Image
//                 source={{ uri: `${API_URL}/${v.photo}` }}

//                 style={styles.photo}
//               />
//             )}
//           </View>
//         </View>
//       ))}
//     </ScrollView>
//   );
// }
// const styles = StyleSheet.create({
//   container: { padding: 20 },
//   card: {
//     backgroundColor: "#fff",
//     padding: 12,
//     marginVertical: 8,
//     borderRadius: 8,
//     elevation: 3,
//   },
//   row: {
//     flexDirection: "row",       // horizontal row
//     justifyContent: "space-between",
//   },
//   textContainer: {
//     flex: 1,                     // take remaining space
//     paddingRight: 10,            // small gap before photo
//   },
//   photo: {
//     width: 100,                  // square photo
//     height: 100,
//     borderRadius: 8,
//     resizeMode: "cover",
//   },
// });
import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, StyleSheet, Image ,TextInput,RefreshControl } from "react-native";
import axios from "axios";          
import API_URL from "./config/api";
import DateTimePicker from "@react-native-community/datetimepicker";
export default function HistoryScreen() {
  const [history, setHistory] = useState([]);
  const [searchText, setSearchText] = useState("");
const [selectedDate, setSelectedDate] = useState(new Date());
const [filteredHistory, setFilteredHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);


  useEffect(() => {
  fetchHistory();
}, []);

useEffect(() => {
  filterHistory();
}, [history, searchText, selectedDate]);

  const filterHistory = () => {
  const selected = new Date(selectedDate);
  selected.setHours(0, 0, 0, 0);

  const todayFiltered = history.filter((v) => {
    if (!v.inTime) return false;

    const inDate = new Date(v.inTime);
    inDate.setHours(0, 0, 0, 0);

    const sameDate = inDate.getTime() === selected.getTime();

    const searchMatch =
      searchText.trim() === "" ||
      v.name?.toLowerCase().includes(searchText.toLowerCase()) ||
      v.mobile?.includes(searchText);

    return sameDate && searchMatch;
  });

  setFilteredHistory(todayFiltered);
};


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

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/api/visitors/history`);
      setHistory(res.data);
    } catch (err) {
      console.log("History fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  // Pull to refresh handler
  const onRefresh = async () => {
    await fetchHistory();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading history...</Text>
      </View>
    );
  }
  return (
    
    <ScrollView 
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.heading}>Visitor History</Text>

      {/* 🔍 Search */}
    <TextInput
      placeholder="Search by Name or Mobile"
      value={searchText}
      onChangeText={setSearchText}
      style={styles.searchInput}
    />

    {/* 📅 Date Search */}
<TextInput
  placeholder="Select Date"
  value={selectedDate.toDateString()}
  onFocus={() => setShowDatePicker(true)}
  style={styles.searchInput}
  editable={false}
/>

{showDatePicker && (
  <DateTimePicker
    value={selectedDate}
    mode="date"
    display="default"
    onChange={(event, date) => {
      setShowDatePicker(false);
      if (date) setSelectedDate(date);
    }}
  />
)} 
<Text
  style={{ textAlign: "right", color: "blue", marginBottom: 10 }}
  onPress={() => {
    setSearchText("");        
    setShowDatePicker(true);      
  }}
>
  Reset Date
</Text>
      {/* {history.length === 0 ? ( */}
      {filteredHistory.length === 0 ? (
        <View style={styles.emptyContainer}>
          {/* <Text style={styles.emptyText}>No Visitor History</Text> */}
          <Text style={styles.emptyText}>No visitors found</Text>
        </View>
      ) : (
        filteredHistory.map((v, i) => (

          <View key={`${v.visitorId}-${i}`} style={styles.card}>
            {/* ✅ Status Indicator */}
            <View style={[
              styles.statusIndicator, 
              v.outTime ? styles.statusExited : styles.statusActive
            ]}>
              <Text style={styles.statusText}>
                {v.outTime ? 'EXITED' : 'ACTIVE'}
              </Text>
            </View>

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
                </Text></Text>
                <Text style={styles.labelText}>OUT Time: <Text style={styles.valueText}>
                  {v.outTime ? new Date(v.outTime).toLocaleString() : 'Not exited yet'}
                </Text></Text>
              </View> */}
              <Text style={styles.labelText}>IN Time: <Text style={styles.valueText}>
                  {formatDateTime(v.inTime)}
                </Text></Text>
                <Text style={styles.labelText}>OUT Time: <Text style={styles.valueText}>
                  {v.outTime ? formatDateTime(v.outTime) : 'Not exited yet'}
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
          </View>
        ))
      )}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  searchInput: {
  backgroundColor: "#fff",
  padding: 12,
  borderRadius: 8,
  marginBottom: 12,
  borderWidth: 1,
  borderColor: "#ddd",
},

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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 50,
  },
  emptyText: {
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
  statusIndicator: {
    position: "absolute",
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: "#28a745",
  },
  statusExited: {
    backgroundColor: "#6c757d",
  },
  statusText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  textContainer: {
    flex: 1,
    paddingRight: 15,
    marginTop: 10,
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
    marginTop: 10,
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
});