import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

export function BarcodeScannerSheet({ visible, onClose, onDetected }) {
  const [permission, requestPermission] = useCameraPermissions();
  const lastCode = useRef("");

  function handleScan(event) {
    const code = event?.data;
    if (!code || code === lastCode.current) {
      return;
    }

    lastCode.current = code;
    onDetected(code);
    setTimeout(() => {
      lastCode.current = "";
    }, 1000);
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Scan product barcode</Text>
              <Text style={styles.subtext}>Point the camera at the barcode to fetch the product instantly.</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          {!permission?.granted ? (
            <View style={styles.permissionBox}>
              <Text style={styles.permissionText}>Camera access is required to scan barcodes.</Text>
              <Pressable style={styles.permissionButton} onPress={requestPermission}>
                <Text style={styles.permissionButtonText}>Allow camera</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.cameraWrap}>
              <CameraView
                style={styles.camera}
                facing="back"
                onBarcodeScanned={handleScan}
                barcodeScannerSettings={{
                  barcodeTypes: ["ean13", "ean8", "code128", "code39", "upc_a", "upc_e"],
                }}
              />
              <View pointerEvents="none" style={styles.scanFrame} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(14, 18, 24, 0.72)",
  },
  sheet: {
    backgroundColor: "#fff6eb",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    gap: 16,
    minHeight: "74%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1c2230",
  },
  subtext: {
    marginTop: 4,
    color: "#667085",
    maxWidth: 260,
  },
  closeButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
  closeText: {
    color: "#1c2230",
    fontWeight: "700",
  },
  permissionBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  permissionText: {
    color: "#475467",
    textAlign: "center",
  },
  permissionButton: {
    backgroundColor: "#d76f30",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
  },
  permissionButtonText: {
    color: "#fff",
    fontWeight: "700",
  },
  cameraWrap: {
    flex: 1,
    minHeight: 420,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#10131a",
  },
  camera: {
    flex: 1,
  },
  scanFrame: {
    position: "absolute",
    left: "15%",
    right: "15%",
    top: "26%",
    height: 200,
    borderWidth: 3,
    borderColor: "#f3b55e",
    borderRadius: 24,
  },
});
