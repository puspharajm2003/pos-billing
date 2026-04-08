import { CameraView, useCameraPermissions } from "expo-camera";
import { useEffect, useRef } from "react";

export function BarcodeScannerSheet({ visible, onClose, onDetected }) {
  const [permission, requestPermission] = useCameraPermissions();
  const lastCode = useRef("");

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    function onKeydown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  }, [visible, onClose]);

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

  if (!visible) {
    return null;
  }

  return (
    <div className="scanner-backdrop" onClick={onClose}>
      <div className="scanner-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="scanner-head">
          <div>
            <p className="scanner-kicker">Live Barcode Scan</p>
            <h3>Scan product barcode</h3>
            <p className="scanner-copy">Point the camera at the barcode to add the product to the bill.</p>
          </div>
          <button className="web-secondary-button" onClick={onClose}>
            Close
          </button>
        </div>

        {!permission?.granted ? (
          <div className="scanner-permission">
            <p>Camera access is required to scan barcodes from the web dashboard.</p>
            <button className="web-primary-button" onClick={requestPermission}>
              Allow camera
            </button>
          </div>
        ) : (
          <div className="scanner-camera-wrap">
            <CameraView
              style={{ width: "100%", height: "100%" }}
              facing="back"
              onBarcodeScanned={handleScan}
              barcodeScannerSettings={{
                barcodeTypes: ["ean13", "ean8", "code128", "code39", "upc_a", "upc_e"],
              }}
            />
            <div className="scanner-frame" />
          </div>
        )}
      </div>
    </div>
  );
}
