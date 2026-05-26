import cv2
import numpy as np
import os

class ClassicalPotholeDetector:
    def __init__(self, min_contour_area=800, max_contour_area=80000, aspect_ratio_range=(0.4, 2.5)):
        self.min_contour_area = min_contour_area
        self.max_contour_area = max_contour_area
        self.aspect_ratio_range = aspect_ratio_range

    def detect(self, image_path, output_path=None):
        """
        Runs classical CV contours pipeline to find potholes.
        Returns:
            dict containing:
                detected (bool)
                severity (str): MINOR, MODERATE, CRITICAL
                confidence (float)
                contours_count (int)
                annotated_image_path (str)
        """
        img = cv2.imread(image_path)
        if img is None:
            raise FileNotFoundError(f"Image not found at {image_path}")

        height, width, _ = img.shape
        img_area = width * height

        # 1. Grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # 2. Gaussian Blur to reduce high frequency noise/texture of asphalt
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)

        # 3. Edge Detection (Canny)
        # Using adaptive thresholds based on median pixel values
        v = np.median(blurred)
        lower = int(max(0, (1.0 - 0.33) * v))
        upper = int(min(255, (1.0 + 0.33) * v))
        edges = cv2.Canny(blurred, lower, upper)

        # 4. Morphological Close to connect disjoint contours
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel)

        # 5. Find Contours
        contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        detected_potholes = []
        total_pothole_area = 0

        for contour in contours:
            area = cv2.contourArea(contour)
            # Filter contours based on area
            if area < self.min_contour_area or area > self.max_contour_area:
                continue

            # Bounding box aspect ratio filtering
            x, y, w, h = cv2.boundingRect(contour)
            aspect_ratio = float(w) / h
            if aspect_ratio < self.aspect_ratio_range[0] or aspect_ratio > self.aspect_ratio_range[1]:
                continue

            # Eccentricity / Solidity check (Potholes are generally irregular ellipses/solids)
            hull = cv2.convexHull(contour)
            hull_area = cv2.contourArea(hull)
            solidity = float(area) / hull_area if hull_area > 0 else 0
            if solidity < 0.5:
                continue

            detected_potholes.append((x, y, w, h, area))
            total_pothole_area += area

        # Draw results on image
        annotated_img = img.copy()
        for (x, y, w, h, area) in detected_potholes:
            # Draw bounding box (Orange/Red)
            cv2.rectangle(annotated_img, (x, y), (x + w, y + h), (0, 165, 255), 2)
            cv2.putText(annotated_img, "POTHOLE", (x, y - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 165, 255), 2)

        # Write output if requested
        if output_path:
            cv2.imwrite(output_path, annotated_img)

        # Severity Classification based on cumulative area relative to image dimensions
        pct_area = (total_pothole_area / img_area) * 100
        detected = len(detected_potholes) > 0
        
        severity = "MINOR"
        if pct_area >= 6.0:
            severity = "CRITICAL"
        elif pct_area >= 2.0:
            severity = "MODERATE"

        # Calculate a pseudo confidence score based on the solidity metrics
        avg_confidence = 0.5 + (min(pct_area, 10.0) / 20.0) if detected else 0.0
        avg_confidence = min(avg_confidence, 0.92)  # Cap classical confidence at 92%

        return {
            "detected": detected,
            "severity": severity if detected else "NONE",
            "confidence": round(avg_confidence, 4),
            "contours_count": len(detected_potholes),
            "percentage_area": round(pct_area, 2),
            "detections": [{"x": x, "y": y, "w": w, "h": h, "area": int(area)} for (x, y, w, h, area) in detected_potholes]
        }

if __name__ == "__main__":
    # Test script if executed directly
    import random
    
    images_dir = r"t:\Downloads\Java Project\dataset\annotated-images"
    test_files = [f for f in os.listdir(images_dir) if f.endswith('.jpg')]
    if test_files:
        sample_img = os.path.join(images_dir, random.choice(test_files))
        output_img = "sample_classical_output.jpg"
        
        detector = ClassicalPotholeDetector()
        print(f"Running detection on sample image: {sample_img}")
        res = detector.detect(sample_img, output_img)
        print("Detection Result:")
        print(res)
        print(f"Annotated sample image saved to {output_img}")
    else:
        print("No images found to test classical detector.")
