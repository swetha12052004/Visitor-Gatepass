import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  LogBox,
  Platform,
  AppState,
} from "react-native";

// Suppress warnings
LogBox.ignoreLogs(['expo-image-picker', 'Setting a timer', 'Warning: ...']);

import * as DocumentPicker from "expo-document-picker";
import { CameraView, useCameraPermissions } from "expo-camera";
import { TextInput } from "react-native";
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function InvoiceScreen() {
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [qrData, setQrData] = useState("");
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [showExtraFields, setShowExtraFields] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Form data
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [securityNumber, setSecurityNumber] = useState("");
  const [securityDate, setSecurityDate] = useState("");
  const [numberOfPacks, setNumberOfPacks] = useState("");
  const [weight, setWeight] = useState("");
  const [currency, setCurrency] = useState("INR");
  
  const [qrPopulated, setQrPopulated] = useState(false);
  const [aiExtractedData, setAiExtractedData] = useState(null);
  const [qrDecodedData, setQrDecodedData] = useState(null);
  const [showAIData, setShowAIData] = useState(false);

  const isCameraOpening = useRef(false);
  const isMounted = useRef(true);
  
  // ========== ADD THESE REFS FOR FIX ==========
  const isSaving = useRef(false);
  const saveTimeout = useRef(null);
  const isInitialMount = useRef(true);

  // SAVE STATE TO ASYNCSTORAGE
  const saveState = async () => {
    try {
      const stateToSave = {
        invoiceNumber,
        invoiceDate,
        securityNumber,
        securityDate,
        numberOfPacks,
        weight,
        currency,
        qrData,
        qrPopulated,
        showExtraFields,
      };
      await AsyncStorage.setItem('invoiceState', JSON.stringify(stateToSave));
      console.log("✅ State saved");
    } catch (error) {
      console.error("Save error:", error);
    }
  };

  // LOAD STATE FROM ASYNCSTORAGE
  const loadState = async () => {
    try {
      const savedState = await AsyncStorage.getItem('invoiceState');
      if (savedState) {
        const state = JSON.parse(savedState);
        setInvoiceNumber(state.invoiceNumber || "");
        setInvoiceDate(state.invoiceDate || "");
        setSecurityNumber(state.securityNumber || "");
        setSecurityDate(state.securityDate || "");
        setNumberOfPacks(state.numberOfPacks || "");
        setWeight(state.weight || "");
        setCurrency(state.currency || "INR");
        setQrData(state.qrData || "");
        setQrPopulated(state.qrPopulated || false);
        setShowExtraFields(state.showExtraFields || false);
        console.log("✅ State loaded");
      }
    } catch (error) {
      console.error("Load error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // ========== FIXED: Auto-save with Debounce ==========
  useEffect(() => {
    // Don't save while loading or processing
    if (isLoading || isProcessing) return;
    
    // Clear previous timeout
    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current);
    }
    
    // Debounce save - waits 2 seconds after last change
    saveTimeout.current = setTimeout(() => {
      if (!isSaving.current && !isProcessing) {
        isSaving.current = true;
        console.log("💾 Saving state...");
        saveState()
          .catch(err => console.error("Save error:", err))
          .finally(() => {
            setTimeout(() => {
              isSaving.current = false;
            }, 500);
          });
      }
    }, 2000); // 2 second delay
    
    return () => {
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }
    };
  }, [invoiceNumber, invoiceDate, securityNumber, securityDate, 
      numberOfPacks, weight, qrData, qrPopulated, showExtraFields, isLoading, isProcessing]);

  // ========== FIXED: Load saved state on mount only ==========
  useEffect(() => {
    let isActive = true;
    
    // Initial load only once
    loadState();
    
    // Handle app state changes - DON'T RELOAD IMMEDIATELY
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      // Only reload if not first mount and not processing
      if (nextAppState === 'active' && !isInitialMount.current && isActive && !isProcessing) {
        console.log("App became active, but NOT reloading to prevent loop");
        // Commented out to prevent reload loop
        // setTimeout(() => {
        //   if (isActive && !isProcessing) {
        //     loadState();
        //   }
        // }, 500);
      }
      isInitialMount.current = false;
    });
    
    return () => {
      isActive = false;
      subscription.remove();
    };
  }, [isProcessing]);

  // Cleanup on unmount
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Request camera permissions on mount
  useEffect(() => {
    const requestPermissions = async () => {
      try {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        
        if (cameraStatus !== 'granted') {
          Alert.alert('Permission Needed', 'Camera permission is required to capture photos');
        }
      } catch (error) {
        console.error("Permission error:", error);
      }
    };
    
    requestPermissions();
  }, []);

  // Function to extract and populate form fields from QR data
  const populateFormFromQR = (qrDecoded) => {
    console.log("📱 Populating form from QR data");
    
    const docNumber = qrDecoded.document_number || qrDecoded.DocNo || qrDecoded.InvoiceNo || qrDecoded.invoice_no || "";
    const docDate = qrDecoded.document_date || qrDecoded.DocDt || qrDecoded.InvoiceDate || qrDecoded.invoice_date || "";
    const irn = qrDecoded.irn || qrDecoded.Irn || qrDecoded.IRN || qrDecoded.securityNumber || "";
    const irnDate = qrDecoded.irn_date || qrDecoded.IrnDt || qrDecoded.IRNDt || "";
    
    setInvoiceNumber(docNumber);
    setInvoiceDate(docDate);
    setSecurityNumber(irn);
    setSecurityDate(irnDate);
    setQrPopulated(true);
  };

  // Function to manually decode QR string
  const decodeQRString = (qrString) => {
    try {
      if (qrString.startsWith('{') || qrString.startsWith('[')) {
        return JSON.parse(qrString);
      }
      
      if (qrString.includes('|')) {
        const parts = qrString.split('|');
        if (parts.length >= 4) {
          return {
            document_number: parts[0],
            document_date: parts[1],
            irn: parts[2],
            irn_date: parts[3],
            seller_gstin: parts[4] || "",
            buyer_gstin: parts[5] || "",
            total_invoice_value: parseFloat(parts[6]) || 0
          };
        }
      }
      
      if (qrString.includes('.') && qrString.split('.').length === 3) {
        try {
          const parts = qrString.split('.');
          const base64Url = parts[1];
          let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          while (base64.length % 4) {
            base64 += '=';
          }
          const jsonStr = atob(base64);
          const decoded = JSON.parse(jsonStr);
          
          if (decoded && decoded.data) {
            if (typeof decoded.data === 'string') {
              return JSON.parse(decoded.data);
            }
            return decoded.data;
          }
          return decoded;
        } catch (jwtError) {
          console.log("Not a valid JWT");
        }
      }
      
      return null;
    } catch (error) {
      console.error("QR decode error:", error);
      return null;
    }
  };

  const pickInvoiceFile = async () => {
    // Prevent multiple picks
    if (isProcessing) return;
    
    try {
      console.log("Picking document...");
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const file = result.assets[0];
        
        let processedUri = file.uri;
        let processedName = file.name || "invoice.jpg";
        let processedMimeType = file.mimeType || "image/jpeg";
        
        if (file.mimeType && file.mimeType.includes('image') && file.size > 500 * 1024) {
          try {
            const compressed = await ImagePicker.manipulateAsync(
              file.uri,
              [{ resize: { width: 600 } }],
              { compress: 0.5, format: ImagePicker.ImageFormat.JPEG }
            );
            processedUri = compressed.uri;
            processedMimeType = "image/jpeg";
            console.log("Image compressed successfully");
          } catch (compressError) {
            console.log("Compression failed, using original");
          }
        }
        
        if (isMounted.current) {
          setInvoiceFile({
            uri: processedUri,
            name: processedName,
            mimeType: processedMimeType,
          });
          setShowExtraFields(true);
          Alert.alert("Success", "File selected successfully!");
        }
      }
    } catch (error) {
      console.error("Document picker error:", error);
      Alert.alert("Error", "Failed to pick file: " + error.message);
    }
  };

  const handleBarCodeScanned = ({ data }) => {
    setScanning(false);
    setQrData(data);
    
    const decodedQR = decodeQRString(data);
    if (decodedQR) {
      populateFormFromQR(decodedQR);
      setQrDecodedData(decodedQR);
      Alert.alert("Success", "QR Code scanned and data populated!");
    } else {
      Alert.alert("Success", "QR Code scanned successfully!");
    }
    
    setShowExtraFields(true);
  };

  const captureInvoicePhoto = useCallback(async () => {
    if (isCameraOpening.current || isCameraLoading || isProcessing) {
      console.log("Camera already opening or processing, skipping...");
      return;
    }
    
    try {
      isCameraOpening.current = true;
      setIsCameraLoading(true);
      console.log("Opening camera...");
      
      const { status: cameraStatus } = await ImagePicker.getCameraPermissionsAsync();
      if (cameraStatus !== 'granted') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert("Permission Denied", "Camera permission is required");
          return;
        }
      }
      
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.4,
        base64: false,
        exif: false,
      });
      
      if (!result.canceled && result.assets && result.assets[0]) {
        const file = result.assets[0];
        
        let processedUri = file.uri;
        let processedMimeType = file.mimeType || "image/jpeg";
        
        try {
          const compressed = await ImagePicker.manipulateAsync(
            file.uri,
            [{ resize: { width: 600 } }],
            { compress: 0.4, format: ImagePicker.ImageFormat.JPEG }
          );
          processedUri = compressed.uri;
          processedMimeType = "image/jpeg";
          console.log("Image compressed successfully");
        } catch (compressError) {
          console.log("Compression failed, using original");
        }
        
        if (isMounted.current) {
          const newInvoiceFile = {
            uri: processedUri,
            name: `invoice_${Date.now()}.jpg`,
            mimeType: processedMimeType,
          };
          
          setInvoiceFile(newInvoiceFile);
          setShowExtraFields(true);
          Alert.alert("Success", "Photo captured successfully!");
        }
      }
    } catch (error) {
      console.error("Camera error:", error);
      if (isMounted.current) {
        Alert.alert(
          "Camera Error", 
          "Unable to open camera. Please use 'Choose File' to select an invoice image.",
          [
            { text: "OK", style: "cancel" },
            { text: "Choose File", onPress: pickInvoiceFile }
          ]
        );
      }
    } finally {
      setTimeout(() => {
        if (isMounted.current) {
          isCameraOpening.current = false;
          setIsCameraLoading(false);
        }
      }, 1000);
    }
  }, [isCameraLoading, isProcessing]);

  const handleProcessInvoice = async () => {
    console.log("🔥 Processing invoice...");
    try {
      setIsProcessing(true);
      
      if (!invoiceFile || !invoiceFile.uri) {
        throw new Error("No invoice file selected");
      }

      if (!qrData) {
        throw new Error("Please scan QR code first");
      }

      Alert.alert("Processing", "Please wait while we process your invoice...");

      let base64Data;
      try {
        const fileInfo = await FileSystem.getInfoAsync(invoiceFile.uri);
        if (!fileInfo.exists) {
          throw new Error("File does not exist");
        }
        
        base64Data = await FileSystem.readAsStringAsync(invoiceFile.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
      } catch (readError) {
        console.error("Error reading file:", readError);
        const response = await fetch(invoiceFile.uri);
        const blob = await response.blob();
        base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = reader.result.split(',')[1];
            resolve(base64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }

      const padBase64 = (base64) => {
        let cleanBase64 = base64.replace(/=+$/, '');
        const padding = (4 - (cleanBase64.length % 4)) % 4;
        return cleanBase64 + '='.repeat(padding);
      };

      const paddedBase64 = padBase64(base64Data);
      
      const payload = {
        image: `data:${invoiceFile.mimeType || 'image/jpeg'};base64,${paddedBase64}`,
        qr_value: qrData
      };
      
      console.log("📤 Sending request to backend...");
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      
      const response = await fetch("http://192.168.101.21:5001/extract_invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      const result = await response.json();
      
      console.log("📦 Full API Response:", JSON.stringify(result, null, 2));
      
      if (!response.ok) {
        throw new Error(result.error || `HTTP ${response.status}`);
      }

      console.log("✅ Response received");
      
      if (result.ai_extracted_data) {
        console.log("✅ Setting AI Extracted Data");
        setAiExtractedData(result.ai_extracted_data);
        setInvoiceNumber(result.ai_extracted_data.invoice_no || "");
        setInvoiceDate(result.ai_extracted_data.invoice_date || "");
      }
      
      if (result.qr_decoded_data) {
        console.log("✅ Setting QR Decoded Data");
        setQrDecodedData(result.qr_decoded_data);
        setSecurityNumber(result.qr_decoded_data.irn || "");
        setSecurityDate(result.qr_decoded_data.irn_date || "");
      }

      // ========== SEND ASN HEADER API ==========
      console.log("📤 Sending ASN Header API request...");
      
      const formatToISO = (dateString) => {
        if (!dateString) return new Date().toISOString();
        try {
          let parsedDate = new Date(dateString);
          if (isNaN(parsedDate.getTime())) {
            if (dateString.includes('/')) {
              const parts = dateString.split('/');
              parsedDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
            }
          }
          return parsedDate.toISOString();
        } catch (e) {
          return new Date().toISOString();
        }
      };
      
      const invoiceValue = result.ai_extracted_data?.invoice_total_amount || 
                          result.qr_decoded_data?.total_invoice_value || 
                          0;
      
      const calculateShipDate = () => {
        const invoiceDateObj = new Date(formatToISO(invoiceDate));
        invoiceDateObj.setMinutes(invoiceDateObj.getMinutes() + 5);
        return invoiceDateObj.toISOString();
      };
      
      const asnPayload = {
        sfbp: "SUP000352",
        cdf_scdt: formatToISO(securityDate),
        cdf_scnm: securityNumber || "",
        cdf_invd: formatToISO(invoiceDate),
        cdf_einv: invoiceNumber || "",
        cwar: "DRM",
        cwun: "KGS",
        cdf_deri: parseFloat(invoiceValue) || 0,
        pcsp: invoiceNumber || "",
        shdt: calculateShipDate(),
        cdf_pack: parseInt(numberOfPacks) || 1,
        wght: parseFloat(weight) || 0,
        curr: currency || "INR",
        cdf_iamt: parseFloat(invoiceValue) || 0
      };
      
      console.log("📦 ASN Payload:", JSON.stringify(asnPayload, null, 2));
      
      // Send to ASN Header API through YOUR SERVER PROXY
      const asnResponse = await fetch("http://192.168.101.21:5001/api/asn_header", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(asnPayload),
      });
      
      const asnResult = await asnResponse.json();
      console.log("✅ ASN Response:", JSON.stringify(asnResult, null, 2));
      
      if (!asnResponse.ok) {
        console.warn("ASN API returned error:", asnResult);
        Alert.alert(
          "Partial Success", 
          "Invoice processed successfully but ASN submission had an issue.\n\nPlease check ASN status manually."
        );
      } else {
        Alert.alert("Success", "Invoice processed and ASN data submitted successfully!");
      }

    } catch (error) {
      console.error("Error:", error);
      if (error.name === 'AbortError') {
        Alert.alert("Timeout", "Request timed out. Please try again.");
      } else {
        Alert.alert(
          "Processing Error",
          error.message || "Failed to process invoice. Please try again."
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    Alert.alert(
      "Reset Form",
      "Are you sure you want to reset all data?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Reset", 
          style: "destructive",
          onPress: async () => {
            setInvoiceFile(null);
            setQrData("");
            setInvoiceNumber("");
            setInvoiceDate("");
            setSecurityNumber("");
            setSecurityDate("");
            setNumberOfPacks("");
            setWeight("");
            setCurrency("INR");
            setAiExtractedData(null);
            setQrDecodedData(null);
            setShowExtraFields(false);
            setQrPopulated(false);
            setShowAIData(false);
            await AsyncStorage.removeItem('invoiceState');
            Alert.alert("Success", "Form reset successfully!");
          }
        }
      ]
    );
  };

  const renderLineItems = (items) => {
    if (!items || items.length === 0) return null;
    
    return items.map((item, index) => (
      <View key={index} style={styles.itemCard}>
        <Text style={styles.itemText}>Description: {item.description}</Text>
        <Text style={styles.itemText}>HSN/SAC: {item.hsn_sac}</Text>
        <Text style={styles.itemText}>Quantity: {item.quantity}</Text>
        <Text style={styles.itemText}>Unit Price: ₹{item.unit_price}</Text>
        <Text style={styles.itemText}>Line Total: ₹{item.line_total}</Text>
        <Text style={styles.itemText}>Tax Rate: {item.tax_rate}%</Text>
        <Text style={styles.itemText}>Tax Amount: ₹{item.tax_amount}</Text>
      </View>
    ));
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={{ marginTop: 10 }}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Invoice Validation System</Text>

      {qrPopulated && (
        <View style={[styles.box, { backgroundColor: '#d4edda', borderColor: '#c3e6cb' }]}>
          <Text style={[styles.label, { color: '#155724', textAlign: 'center' }]}>
            ✓ Data populated from QR Code (Reliable Source)
          </Text>
        </View>
      )}

      <View style={styles.box}>
        <Text style={styles.label}>1. Upload Invoice</Text>
        
        <View style={{ height: 10 }} />
        
        <TouchableOpacity 
          style={[styles.button, isCameraLoading && styles.buttonDisabled]} 
          onPress={captureInvoicePhoto}
          activeOpacity={0.7}
          disabled={isCameraLoading}
        >
          <Text style={styles.buttonText}>
            {isCameraLoading ? "Opening Camera..." : "📷 Capture Photo"}
          </Text>
        </TouchableOpacity>
        
        <View style={{ height: 10 }} />
        
        <TouchableOpacity style={styles.button} onPress={pickInvoiceFile}>
          <Text style={styles.buttonText}>📁 Choose File</Text>
        </TouchableOpacity>
        
        {invoiceFile && (
          <>
            <Text style={styles.fileText} numberOfLines={1}>
              Selected: {invoiceFile.name}
            </Text>
            
            {invoiceFile?.uri && invoiceFile.mimeType?.includes('image') && (
              <Image
                source={{ uri: invoiceFile.uri }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            )}
          </>
        )}
      </View>

      <View style={styles.box}>
        <Text style={styles.label}>2. Scan QR Code</Text>
        <Text style={[styles.subLabel, { color: '#28a745' }]}>
          ⚠️ Form fields will be populated from QR data ONLY
        </Text>
        
        <View style={{ height: 10 }} />
        
        <TouchableOpacity
          style={styles.button}
          onPress={() => setScanning(true)}
        >
          <Text style={styles.buttonText}>📱 Scan QR</Text>
        </TouchableOpacity>

        {qrData !== "" && (
          <Text style={styles.fileText} numberOfLines={2}>
            QR Scanned ✓
          </Text>
        )}
      </View>

      {scanning && (
        <View style={styles.box}>
          {!permission?.granted ? (
            <TouchableOpacity
              style={styles.button}
              onPress={requestPermission}
            >
              <Text style={styles.buttonText}>Allow Camera</Text>
            </TouchableOpacity>
          ) : (
            <CameraView
              style={styles.cameraPreview}
              barcodeScannerSettings={{
                barcodeTypes: ["qr"],
              }}
              onBarcodeScanned={handleBarCodeScanned}
            />
          )}
          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#dc3545', marginTop: 10 }]}
            onPress={() => setScanning(false)}
          >
            <Text style={styles.buttonText}>Cancel Scan</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.extraBox}>
        <Text style={[styles.label, { color: '#28a745' }]}>📱 QR Data (Reliable Source)</Text>
        <Text style={styles.subLabel}>These fields are populated from QR code data</Text>
        
        <Text style={styles.label}>Invoice Number</Text>
        <TextInput
          style={[styles.input, qrPopulated && styles.qrField]}
          value={invoiceNumber}
          onChangeText={setInvoiceNumber}
          placeholder="From QR Code"
          editable={true}
        />

        <Text style={styles.label}>Invoice Date</Text>
        <TextInput
          style={[styles.input, qrPopulated && styles.qrField]}
          value={invoiceDate}
          onChangeText={setInvoiceDate}
          placeholder="From QR Code"
          editable={true}
        />

        <Text style={styles.label}>Security Number (IRN)</Text>
        <TextInput
          style={[styles.input, qrPopulated && styles.qrField, { height: 60 }]}
          value={securityNumber}
          onChangeText={setSecurityNumber}
          placeholder="From QR Code"
          multiline
          editable={true}
        />

        <Text style={styles.label}>Security Date</Text>
        <TextInput
          style={[styles.input, qrPopulated && styles.qrField]}
          value={securityDate}
          onChangeText={setSecurityDate}
          placeholder="From QR Code"
          editable={true}
        />

        <Text style={styles.label}>Number of Packs</Text>
        <TextInput
          style={styles.input}
          value={numberOfPacks}
          onChangeText={setNumberOfPacks}
          placeholder="Enter number of packs"
          keyboardType="numeric"
          editable={true}
        />

        <Text style={styles.label}>Weight</Text>
        <TextInput
          style={styles.input}
          value={weight}
          onChangeText={setWeight}
          placeholder="Enter weight"
          editable={true}
        />

        <Text style={styles.label}>Currency</Text>
        <TextInput
          style={[styles.input, { backgroundColor: '#f5f5f5' }]}
          value={currency}
          editable={false}
          placeholder="INR"
        />
      </View>

      <TouchableOpacity 
        style={[styles.submitBtn, { opacity: isProcessing ? 0.7 : 1 }]} 
        onPress={handleProcessInvoice}
        disabled={isProcessing || !invoiceFile || !qrData}
      >
        {isProcessing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color="#fff" style={{ marginRight: 10 }} />
            <Text style={styles.submitText}>Processing...</Text>
          </View>
        ) : (
          <Text style={styles.submitText}>SUBMIT</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.button, { backgroundColor: '#6c757d', marginTop: 10, marginBottom: 15 }]} 
        onPress={resetForm}
      >
        <Text style={styles.buttonText}>Reset Form</Text>
      </TouchableOpacity>

      {aiExtractedData && (
        <TouchableOpacity 
          style={[styles.button, { backgroundColor: '#6c757d', marginTop: 10 }]} 
          onPress={() => setShowAIData(!showAIData)}
        >
          <Text style={styles.buttonText}>
            {showAIData ? "Hide AI Extracted Data" : "Show AI Extracted Data (Reference Only)"}
          </Text>
        </TouchableOpacity>
      )}

      {showAIData && aiExtractedData && (
        <View style={[styles.extraBox, { backgroundColor: '#fff3cd', borderColor: '#ffc107' }]}>
          <Text style={[styles.label, { color: '#856404' }]}>⚠️ AI Extracted Data (For Reference Only)</Text>
          <Text style={styles.subLabel}>This data may be incorrect - Not used in form fields</Text>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Invoice No (AI):</Text>
            <Text style={styles.infoValue}>{aiExtractedData.invoice_no}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Invoice Date (AI):</Text>
            <Text style={styles.infoValue}>{aiExtractedData.invoice_date}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Seller GSTIN:</Text>
            <Text style={styles.infoValue}>{aiExtractedData.seller_gstin}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Seller Name:</Text>
            <Text style={styles.infoValue}>{aiExtractedData.seller_name}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Buyer GSTIN:</Text>
            <Text style={styles.infoValue}>{aiExtractedData.buyer_gstin}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Buyer Name:</Text>
            <Text style={styles.infoValue}>{aiExtractedData.buyer_name}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Total Amount:</Text>
            <Text style={[styles.infoValue, { fontWeight: 'bold' }]}>₹{aiExtractedData.invoice_total_amount}</Text>
          </View>
          
          <Text style={[styles.label, { marginTop: 15 }]}>Line Items:</Text>
          {renderLineItems(aiExtractedData.line_items)}
        </View>
      )}

      {qrDecodedData && (
        <View style={[styles.extraBox, { backgroundColor: '#d4edda', borderColor: '#c3e6cb' }]}>
          <Text style={[styles.label, { color: '#155724' }]}>✅ QR Decoded Data (Source of Truth)</Text>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Document No:</Text>
            <Text style={styles.infoValue}>{qrDecodedData.document_number}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Document Date:</Text>
            <Text style={styles.infoValue}>{qrDecodedData.document_date}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Document Type:</Text>
            <Text style={styles.infoValue}>{qrDecodedData.document_type}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Seller GSTIN:</Text>
            <Text style={styles.infoValue}>{qrDecodedData.seller_gstin}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Buyer GSTIN:</Text>
            <Text style={styles.infoValue}>{qrDecodedData.buyer_gstin}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Total Value:</Text>
            <Text style={[styles.infoValue, { fontWeight: 'bold' }]}>₹{qrDecodedData.total_invoice_value}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>IRN:</Text>
            <Text style={styles.infoValue}>{qrDecodedData.irn}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>IRN Date:</Text>
            <Text style={styles.infoValue}>{qrDecodedData.irn_date}</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#f5f5f5",
    flexGrow: 1
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center'
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#333"
  },
  subLabel: {
    fontSize: 11,
    color: "#666",
    marginBottom: 8,
    textAlign: "center"
  },
  box: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ccc",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#333"
  },
  button: {
    backgroundColor: "#007bff",
    padding: 12,
    borderRadius: 6,
    alignItems: "center"
  },
  buttonDisabled: {
    backgroundColor: "#6c757d",
    opacity: 0.7
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14
  },
  fileText: {
    marginTop: 8,
    fontSize: 12,
    color: "#666"
  },
  previewImage: {
    width: "100%",
    height: 200,
    marginTop: 10,
    borderRadius: 8,
    backgroundColor: '#f0f0f0'
  },
  cameraPreview: {
    height: 300,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden'
  },
  submitBtn: {
    backgroundColor: "#28a745",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
    marginBottom: 10
  },
  submitText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold"
  },
  extraBox: {
    marginTop: 20,
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc"
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 12,
    marginBottom: 15,
    backgroundColor: "#fff",
    fontSize: 14
  },
  qrField: {
    borderColor: "#28a745",
    borderWidth: 2,
    backgroundColor: "#f0fff4"
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#555',
    flex: 1
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
    textAlign: 'right'
  },
  itemCard: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 6,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#dee2e6'
  },
  itemText: {
    fontSize: 12,
    color: '#495057',
    marginBottom: 2
  }
});