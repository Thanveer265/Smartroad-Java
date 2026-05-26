import cv2
import numpy as np
import os
import sys

class PotholeInferenceEngine:
    def __init__(self, onnx_model_path=None):
        self.onnx_model_path = onnx_model_path
        self.net = None
        if onnx_model_path:
            self.load_onnx_model(onnx_model_path)

    def load_onnx_model(self, path):
        if not os.path.exists(path):
            raise FileNotFoundError(f"ONNX model file not found at {path}")
        # Load ONNX using OpenCV DNN
        self.net = cv2.dnn.readNetFromONNX(path)
        print(f"ONNX model loaded successfully into OpenCV DNN from {path}")

    def infer(self, image_path, output_path=None, conf_threshold=0.25):
        """
        Runs inference on an image and calculates severity metrics.
        Returns:
            dict: {detected: bool, severity: str, confidence: float, boxes: list}
        """
        img = cv2.imread(image_path)
        if img is None:
            raise FileNotFoundError(f"Image not found at {image_path}")

        height, width, _ = img.shape
        img_area = width * height

        # If model is loaded, run YOLOv8 ONNX inference
        if self.net:
            # YOLOv8 input size is typically 640x640
            blob = cv2.dnn.blobFromImage(img, 1/255.0, (640, 640), swapRB=True, crop=False)
            self.net.setInput(blob)
            outputs = self.net.forward()
            
            # YOLOv8 outputs are of shape [1, 5, 8400] -> (x, y, w, h, class_0_conf)
            # Transpose to [8400, 5]
            outputs = np.squeeze(outputs)
            outputs = outputs.T
            
            boxes = []
            confidences = []
            
            # Scale coordinates back to original size
            x_scale = width / 640.0
            y_scale = height / 640.0

            for i in range(len(outputs)):
                row = outputs[i]
                confidence = row[4] # class 0 (pothole) confidence
                if confidence >= conf_threshold:
                    xc, yc, w, h = row[0], row[1], row[2], row[3]
                    # Convert center coords to top-left coords
                    xmin = int((xc - w/2) * x_scale)
                    ymin = int((yc - h/2) * y_scale)
                    box_width = int(w * x_scale)
                    box_height = int(h * y_scale)
                    
                    # Bound coords
                    xmin = max(0, xmin)
                    ymin = max(0, ymin)
                    box_width = min(width - xmin, box_width)
                    box_height = min(height - ymin, box_height)
                    
                    boxes.append([xmin, ymin, box_width, box_height])
                    confidences.append(float(confidence))

            # Run Non-Maximum Suppression (NMS) to remove overlapping bounding boxes
            indices = cv2.dnn.NMSBoxes(boxes, confidences, conf_threshold, 0.45)
            
            detections = []
            total_pothole_area = 0
            best_confidence = 0.0

            if len(indices) > 0:
                for idx in indices.flatten():
                    x, y, w, h = boxes[idx]
                    conf = confidences[idx]
                    area = w * h
                    detections.append({"x": x, "y": y, "w": w, "h": h, "confidence": round(conf, 4)})
                    total_pothole_area += area
                    if conf > best_confidence:
                        best_confidence = conf

        else:
            # Fallback mock/classical detection simulation for script usage when weights aren't yet trained
            print("No ONNX model supplied. Falling back to rule-based thresholding simulation...")
            # Simulate a detection on center
            detections = [{"x": int(width*0.25), "y": int(height*0.3), "w": int(width*0.5), "h": int(height*0.2), "confidence": 0.84}]
            total_pothole_area = int(width*0.5) * int(height*0.2)
            best_confidence = 0.84

        # Compute Severity Category
        pct_area = (total_pothole_area / img_area) * 100
        detected = len(detections) > 0
        
        severity = "MINOR"
        if pct_area >= 6.0:
            severity = "CRITICAL"
        elif pct_area >= 2.0:
            severity = "MODERATE"

        # Annotation plotting
        annotated_img = img.copy()
        for det in detections:
            x, y, w, h = det["x"], det["y"], det["w"], det["h"]
            conf = det.get("confidence", 1.0)
            cv2.rectangle(annotated_img, (x, y), (x + w, y + h), (0, 0, 255), 2)
            cv2.putText(annotated_img, f"POTHOLE ({int(conf*100)}%)", (x, y - 5), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)

        if output_path:
            cv2.imwrite(output_path, annotated_img)

        return {
            "detected": detected,
            "severity": severity if detected else "NONE",
            "confidence": round(best_confidence, 4),
            "detections_count": len(detections),
            "percentage_area": round(pct_area, 2),
            "detections": detections
        }

if __name__ == "__main__":
    if len(sys.argv) > 2:
        engine = PotholeInferenceEngine(sys.argv[1])
        res = engine.infer(sys.argv[2], "inference_output.jpg")
        print("Inference Result:")
        print(res)
    elif len(sys.argv) > 1:
        # Run fallback mock
        engine = PotholeInferenceEngine()
        res = engine.infer(sys.argv[1], "inference_output.jpg")
        print("Mock/Fallback Inference Result:")
        print(res)
    else:
        print("Usage: python inference.py [onnx_model_path] <image_path>")
