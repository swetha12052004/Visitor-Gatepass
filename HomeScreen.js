import React, { useState, useEffect } from "react";
import {
  View,
  TextInput,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Image,
  Alert,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
const API_URL = "http://192.168.102.124:5000"; 
const DEPT_API_URL = "http://192.168.101.13:5202";
const generateVisitorId = () => "V" + Date.now();
const generateTransactionId = () => "T" + Math.floor(Math.random() * 100000);
export default function HomeScreen({ visitors, setVisitors, history, step, setStep }) {
  const [mobile, setMobile] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [company, setCompany] = useState("");
  const [department, setDepartment] = useState(null);
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
const [employees, setEmployees] = useState([]);
const [employeeSearch, setEmployeeSearch] = useState("");
  const [departments, setDepartments] = useState([]);
  const [personToMeet, setPersonToMeet] = useState(null);
  const filteredEmployees = employees.filter(emp =>
  emp.empname?.toLowerCase().includes(employeeSearch.toLowerCase())
);
  const [purpose, setPurpose] = useState("");
  const [extraMembers, setExtraMembers] = useState(0);
  const [photo, setPhoto] = useState(null);
  const [isNewVisitor, setIsNewVisitor] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [isAddingExtraPerson, setIsAddingExtraPerson] = useState(false); 
  const [existingVisitor, setExistingVisitor] = useState(null); 

  useEffect(() => {
    const fetchActiveVisitors = async () => {
      try {
        const response = await fetch(`${API_URL}/api/visitors/active`);
        if (!response.ok) throw new Error("Server not reachable");
        const data = await response.json();
        setVisitors(data);
      } catch (err) {
        console.error("Failed to fetch active visitors", err);
      }
    };
    fetchActiveVisitors();
  }, []);

  useEffect(() => {
  const fetchDepartments = async () => {
    try {
      const response = await fetch(`${DEPT_API_URL}/deptList`);
      
      if (!response.ok) {
        throw new Error("Department API not reachable");
      }

      const data = await response.json();
      console.log("Departments:", data);
      setDepartments(data);
    } catch (error) {
      console.error("Failed to fetch departments", error.message);
    }
  };
//   const filteredEmployees = employees.filter(emp =>
//   emp.empname?.toLowerCase().includes(employeeSearch.toLowerCase())
// );
  fetchDepartments();
}, []);

useEffect(() => {
  if (!department) return;

  const fetchEmployees = async () => {
    try {
      const response = await fetch(
        `${DEPT_API_URL}/employees/${department.deptcode}`
      );

      if (!response.ok) {
        throw new Error("Employee API not reachable");
      }

      const data = await response.json();
      console.log("Employees:", data);
      setEmployees(data);
    } catch (error) {
      console.error("Failed to fetch employees", error.message);
    }
  };
  fetchEmployees();
}, [department]);
  const handleCheckMobile = async () => {
    if (!mobile) {
      alert("Enter Mobile Number");
      return;
    }
    
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(mobile)) {
      alert("Enter a valid 10-digit mobile number");
      return;
    }
    setLoading(true);
    try {
      const checkResponse = await fetch(`${API_URL}/api/visitors/check/${mobile}`);
      const checkData = await checkResponse.json();
      if (checkData.isActive) {
  Alert.alert(
    "Visitor Already Inside",
    `${checkData.visitor.name} is already inside.\nDo you want to add extra people with this number?`,
    [
      {
        text: "Cancel",
        style: "cancel",
        onPress: () => {
          setLoading(false);
        }
      },
      {
        text: "Add Extra People",
        onPress: () => {
          if (prev) {
            setName(prev.name);
            setAddress(prev.address);
            setCompany(prev.company);
            setDepartment(prev.department);
            if (prev.photo) {
              setPhoto(`${API_URL}/uploads/${prev.photo}`);
            }
            setIsNewVisitor(false);
          } else {
            setName(checkData.visitor.name);
            setAddress(checkData.visitor.address);
            setCompany(checkData.visitor.company);
            setDepartment(checkData.visitor.department);const deptObj = departments.find(
  d => d.deptcode === checkData.visitor.department_code

);

setDepartment(deptObj || null);

            if (checkData.visitor.photo) {
              setPhoto(`${API_URL}/uploads/${checkData.visitor.photo}`);
            }
            setIsNewVisitor(false);
          }
          
          setIsAddingExtraPerson(true); 
          setExistingVisitor(checkData.visitor); 
          
          setPersonToMeet(null);
          setPurpose("");
          setExtraMembers(0);
          setStep(2);
          setLoading(false);
        }
      }
    ]
  );
  return;
}
      // Find visitor in history
      const historyResponse = await fetch(`${API_URL}/api/visitors/history`);
      const allHistory = await historyResponse.json();
      const prev = allHistory.find((v) => v.mobile === mobile);

      if (prev) {
        setName(prev.name);
        setAddress(prev.address);
        setCompany(prev.company);
        const deptObj = departments.find(
  d => d.deptcode === prev.department_code


);

setDepartment(deptObj || null);

        if (prev.photo) {
          setPhoto(`${API_URL}/uploads/${prev.photo}`);
        }
        setIsNewVisitor(false);
      } else {
        setName("");
        setAddress("");
        setCompany("");
        setDepartment("");
        setPhoto(null);
        setIsNewVisitor(true);
      }

      setPersonToMeet(null);
      setPurpose("");
      setExtraMembers(0);
      setStep(2);
      
    } catch (err) {
      console.error("Check failed", err);
      alert("Error checking visitor status");
    } finally {
      setLoading(false);
    }
  };
const pickImage = async () => {
  try {
    // Request permission (this is NOT a hook - it's a regular async function)
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera permission is required to take photos');
      return;
    }

    // Launch camera
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.6,
    });
    
    if (!result.canceled && result.assets && result.assets[0]) {
      setPhoto(result.assets[0].uri);
    }
  } catch (error) {
    console.error("Camera error:", error);
    Alert.alert('Error', 'Failed to open camera: ' + error.message);
  }
};
  // ================= Step 2 =================
  const handleAddVisitor = async () => {
    if (!personToMeet || !purpose) {
      alert("Enter person to meet and purpose");
      return;
    }
    
    if (!department) {
      alert("Please select a department");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("mobile", mobile);
    formData.append("name", name);
    formData.append("address", address);
    formData.append("company", company);
    formData.append("departmentName", department.deptname);
formData.append("departmentCode", department.deptcode);
formData.append("personName", personToMeet.empname);
formData.append("empCode", personToMeet.empcode);
    formData.append("purpose", purpose);
    formData.append("extraMembers", extraMembers.toString());
    if (photo && !photo.includes('uploads/')) {
  // Only upload new photos (not previous ones from server)
  const ext = photo.split(".").pop() || "jpg";
  formData.append("photo", {
    uri: photo,
    name: `${mobile}_${Date.now()}.${ext}`, // Add timestamp for uniqueness
    type: `image/${ext}`,
  });
} else if (photo && photo.includes('uploads/')) {
  // If using previous photo, send filename
  const filename = photo.split('/').pop();
  formData.append("photoFilename", filename);
}

    try {
      const response = await fetch(`${API_URL}/api/visitors`, {
        method: "POST",
        body: formData,
        headers: {
          'Accept': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.error === "Visitor already inside!") {
          alert("Visitor is already inside!");
        } else {
          alert("Failed to add visitor: " + (data.error || "Unknown error"));
        }
        return;
      }

      // alert("Visitor Added!");
      if (isAddingExtraPerson) {
  alert("Extra people added successfully!");
} else {
  alert("Visitor Added!");
}

      
      // Refresh active visitors
      const activeResponse = await fetch(`${API_URL}/api/visitors/active`);
      const activeData = await activeResponse.json();
      setVisitors(activeData);

      // Reset form
      setStep(1);
      setMobile(""); 
      setName(""); 
      setAddress(""); 
      setCompany("");
      setDepartment(null);
setPersonToMeet(null);
      setPurpose("");
      setExtraMembers(0); 
      setPhoto(null); 
      setIsNewVisitor(false);
      setIsAddingExtraPerson(false);
setExistingVisitor(null);
      
    } catch (err) {
      console.error("Upload failed", err);
      alert("Failed to add visitor");
    } finally {
      setLoading(false);
    }
  };
return (
  <KeyboardAvoidingView
    style={{ flex: 1 }}
    behavior={Platform.OS === "ios" ? "padding" : "height"}
  >
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      
      {step === 1 && (
        <>
          <TextInput 
            placeholder="Mobile Number" 
            keyboardType="numeric"
            value={mobile} 
            onChangeText={setMobile} 
            style={styles.input} 
            maxLength={10}
          />
          <Button 
            title={loading ? "Adding..." : "Add Visitor"} 
            onPress={handleCheckMobile}
            disabled={loading}
          />
        </>
      )}
{step === 2 && (
  <>
  {/* Show warning if adding extra people */}
{isAddingExtraPerson && existingVisitor && (
  <View style={styles.warningBox}>
    <Text style={styles.warningText}>
      ⚠️ Adding Extra People
    </Text>
    <Text style={styles.warningSubtext}>
      {existingVisitor.name} is already inside. You are adding extra people with the same contact number.
    </Text>
  </View>
)}
    {/* Photo Section - Show for ALL visitors */}
    <View style={{ alignItems: "center", marginBottom: 15 }}>
      {photo ? (
        <>
          <Image source={{ uri: photo }} style={{ width: 120, height: 160, borderRadius: 8 }} />
          <TouchableOpacity onPress={pickImage} style={styles.editBtn}>
            <Text style={{ color: "#fff", padding: 5 }}>
              {isNewVisitor ? 'Edit Photo' : 'Change Photo'}
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <Button title="Capture Photo" onPress={pickImage} />
      )}
    </View>

          <TextInput placeholder="Name" value={name} onChangeText={setName} style={styles.input} />
          <TextInput placeholder="Address" value={address} onChangeText={setAddress} style={styles.input} />
          <TextInput placeholder="Company" value={company} onChangeText={setCompany} style={styles.input} />
            {/* Department Dropdown Field */}
          <View style={styles.dropdownWrapper}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowDepartmentDropdown(!showDepartmentDropdown)}
            >
              <Text style={department ? styles.dropdownButtonText : styles.dropdownButtonPlaceholder}>
                {department ? department.deptname : "Select Department"}

              </Text>
              <Text style={styles.dropdownArrow}>
                {showDepartmentDropdown ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>
            
            {/* Dropdown Options - appears right below the button */}
            {showDepartmentDropdown && (
              <View style={styles.dropdownList}>
                <ScrollView style={styles.dropdownScroll} nestedScrollEnabled={true}>
                  {departments.map((dept) => (
  <TouchableOpacity
    key={dept.deptcode}
    style={[
      styles.dropdownItem,
      department?.deptcode === dept.deptcode
 && styles.dropdownItemSelected
    ]}
    onPress={() => {
      setDepartment(dept);
      setPersonToMeet(null);   // CLEAR employee
  setEmployees([]);
  setEmployeeSearch("");     
  setShowDepartmentDropdown(false);
    }}
  >
    <Text style={[
      styles.dropdownItemText,
      department?.deptcode === dept.deptcode
 && styles.dropdownItemTextSelected
    ]}>
      {dept.deptname}   
    </Text>
  </TouchableOpacity>
))}

                </ScrollView>
              </View>
            )}
          </View>
 {department && (
  <View style={styles.dropdownWrapper}>

    {/* Search Input */}
    <TextInput
      placeholder="Search Person To Meet"
      value={employeeSearch}
      onChangeText={(text) => {
        setEmployeeSearch(text);
        setShowEmployeeDropdown(true);
      }}
      style={styles.input}
    />

    {/* Dropdown */}
    {showEmployeeDropdown && (
      <View style={styles.dropdownList}>
        <ScrollView
          style={styles.dropdownScroll}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
        >
          {filteredEmployees.length > 0 ? (
            filteredEmployees.map((emp) => (
              <TouchableOpacity
                key={emp.empcode}
                style={[
                  styles.dropdownItem,
                  personToMeet?.empcode === emp.empcode &&
                    styles.dropdownItemSelected,
                ]}
                onPress={() => {
                  setPersonToMeet(emp);
                  setEmployeeSearch(emp.empname);
                  setShowEmployeeDropdown(false);
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    personToMeet?.empcode === emp.empcode &&
                      styles.dropdownItemTextSelected,
                  ]}
                >
                  {emp.empname}
                </Text>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={{ padding: 10, color: "gray" }}>
              No employee found
            </Text>
          )}
        </ScrollView>
      </View>
    )}
  </View>
)}
          <TextInput placeholder="Purpose" value={purpose} onChangeText={setPurpose} style={styles.input} />

          <View style={styles.extraMembersRow}>
            <Text style={{ fontSize: 16 }}>Extra Members: {extraMembers}</Text>
            <View style={styles.extraButtons}>
              <TouchableOpacity style={styles.smallButton} onPress={() => setExtraMembers(extraMembers + 1)}>
                <Text style={styles.buttonText}>+</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.smallButton} onPress={() => setExtraMembers(Math.max(0, extraMembers - 1))}>
                <Text style={styles.buttonText}>-</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Button 
  title={loading ? "Adding..." : (isAddingExtraPerson ? "Add Extra People" : "Add Visitor")} 
  onPress={handleAddVisitor}
  disabled={loading}
/>
        </>
      )}
    </ScrollView>
    </KeyboardAvoidingView>

  );
}

const styles = StyleSheet.create({
  container: { 
    padding: 20,
    paddingBottom: 40,
  },
  input: {
    backgroundColor: "#fff",
    padding: 12,
    marginVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    fontSize: 16,
  },
  extraMembersRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 15,
    paddingHorizontal: 5,
  },
  extraButtons: { 
    flexDirection: "row", 
    gap: 15 
  },
  smallButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#007bff",
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { 
    color: "#fff", 
    fontSize: 20, 
    fontWeight: "bold" 
  },
  editBtn: {
    marginTop: 10,
    backgroundColor: "#007bff",
    borderRadius: 5,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  
  // Dropdown Styles
  dropdownWrapper: {
    position: 'relative',
    marginVertical: 8,
  },
  dropdownButton: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 10,
  },
  dropdownButtonText: {
    fontSize: 16,
    color: "#333",
  },
  dropdownButtonPlaceholder: {
    fontSize: 16,
    color: "#999",
  },
  dropdownArrow: {
    fontSize: 12,
    color: "#666",
  },
  
  // Dropdown List
  dropdownList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    marginTop: 2,
    zIndex: 1000,
    maxHeight: 200,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  dropdownScroll: {
    maxHeight: 200,
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  dropdownItemSelected: {
    backgroundColor: "#007bff",
  },
  dropdownItemText: {
    fontSize: 16,
    color: "#333",
  },
  dropdownItemTextSelected: {
    color: "white",
    fontWeight: "bold",
  },

  employeeDropdownBox: {
  backgroundColor: "#fff",
  borderWidth: 1,
  borderColor: "#ddd",
  borderRadius: 8,
  maxHeight: 150,
  paddingVertical: 5,
  elevation: 5,        // Android
  zIndex: 999,
},

employeeItem: {
  padding: 12,
  borderBottomWidth: 1,
  borderBottomColor: "#f0f0f0",
},

employeeText: {
  fontSize: 16,
  color: "#333",
},
warningBox: {
  backgroundColor: "#fff3cd",
  borderColor: "#ffeaa7",
  borderWidth: 1,
  borderRadius: 8,
  padding: 12,
  marginBottom: 15,
},
warningText: {
  color: "#856404",
  fontSize: 14,
  fontWeight: "bold",
},
warningSubtext: {
  color: "#856404",
  fontSize: 12,
  marginTop: 4,
},
}); 
