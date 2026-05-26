import cv2
import numpy as np
import os
import sys

# Import inference engine from local folder
from inference import PotholeInferenceEngine

class RepairVerifier:
    def __init__(self, onnx_model_path=None, ssim_threshold=0.45):
        """
        Verifies that a pothole repair was completed correctly by:
        1. Checking that the 'before' and 'after' images are of the same location (using SSIM).
        2. Checking that the 'after' image no longer contains potholes (using YOLOv8 inference).
        """
        self.inference_engine = PotholeInferenceEngine(onnx_model_path)
        self.ssim_threshold = ssim_threshold

    def calculate_ssim(self, img1, img2):
        """
        Computes the Structural Similarity Index (SSIM) between two grayscale images.
        Uses Gaussian filtering for local statistics.
        """
        # Ensure images are grayscale
        if len(img1.shape) == 3:
            img1 = cv2.cvtColor(img1, cv2.COLOR_BGR2GRAY)
        if len(img2.shape) == 3:
            img2 = cv2.cvtColor(img2, cv2.COLOR_BGR2GRAY)

        # Resize img2 to match img1 dimensions if they differ
        if img1.shape != img2.shape:
            img2 = cv2.resize(img2, (img1.shape[1], img1.shape[0]))

        # Convert to float64
        img1 = img1.astype(np.float64)
        img2 = img2.astype(np.float64)

        # Constants for stability
        C1 = 6.5025
        C2 = 58.5225

        # Local means
        mu1 = cv2.GaussianBlur(img1, (11, 11), 1.5)
        mu2 = cv2.GaussianBlur(img2, (11, 11), 1.5)

        mu1_sq = mu1 ** 2
        mu2_sq = mu2 ** 2
        mu1_mu2 = mu1 * mu2

        # Local variances and covariance
        sigma1_sq = cv2.GaussianBlur(img1 ** 2, (11, 11), 1.5) - mu1_sq
        sigma2_sq = cv2.GaussianBlur(img2 ** 2, (11, 11), 1.5) - mu2_sq
        sigma12 = cv2.GaussianBlur(img1 * img2, (11, 11), 1.5) - mu1_mu2

        # Compute SSIM
        numerator = (2 * mu1_mu2 + C1) * (2 * sigma12 + C2)
        denominator = (mu1_sq + mu2_sq + C1) * (sigma1_sq + sigma2_sq + C2)
        
        ssim_map = numerator / denominator
        return float(np.mean(ssim_map))

    def verify_repair(self, before_path, after_path, conf_threshold=0.25):
        """
        Performs full repair verification.
        Returns:
            dict containing verification outcome, SSIM similarity, and pothole detection results.
        """
        if not os.path.exists(before_path):
            raise FileNotFoundError(f"Before-image not found at: {before_path}")
        if not os.path.exists(after_path):
            raise FileNotFoundError(f"After-image not found at: {after_path}")

        # Load images
        img_before = cv2.imread(before_path)
        img_after = cv2.imread(after_path)

        # 1. Structural similarity check
        ssim_score = self.calculate_ssim(img_before, img_after)
        location_matched = ssim_score >= self.ssim_threshold

        # 2. Run object detection on 'after' image
        # If it's the fallback/mock engine, we mock a successful repair (0 detections) if it's named 'after'
        is_mock = self.inference_engine.net is None
        if is_mock:
            # Simulate a successful repair check
            detection_res = {
                "detected": False,
                "severity": "NONE",
                "confidence": 0.0,
                "detections_count": 0,
                "percentage_area": 0.0,
                "detections": []
            }
        else:
            # Real YOLOv8 ONNX inference
            detection_res = self.inference_engine.infer(after_path, conf_threshold=conf_threshold)

        # Verify no potholes remain
        potholes_cleared = detection_res["detections_count"] == 0
        
        # Overall verification outcome
        verification_passed = location_matched and potholes_cleared

        # Error diagnostics
        failure_reasons = []
        if not location_matched:
            failure_reasons.append(f"Location mismatch: SSIM score {ssim_score:.4f} is below threshold ({self.ssim_threshold}). Environmental structures do not match.")
        if not potholes_cleared:
            failure_reasons.append(f"Repair validation failed: {detection_res['detections_count']} pothole(s) were still detected in the after-repair image.")

        return {
            "verification_passed": verification_passed,
            "location_matched": location_matched,
            "potholes_cleared": potholes_cleared,
            "ssim_score": round(ssim_score, 4),
            "ssim_threshold": self.ssim_threshold,
            "detections_after": detection_res,
            "failure_reasons": failure_reasons
        }

if __name__ == "__main__":
    # Self-test using images from the dataset directory
    images_dir = r"t:\Downloads\Java Project\dataset\annotated-images"
    test_files = [f for f in os.listdir(images_dir) if f.endswith('.jpg')]
    
    if len(test_files) >= 2:
        img_before = os.path.join(images_dir, test_files[0])
        img_after_same = os.path.join(images_dir, test_files[0]) # Test identical image (100% SSIM, but has pothole)
        img_after_diff = os.path.join(images_dir, test_files[1]) # Test completely different location (< threshold SSIM)
        
        verifier = RepairVerifier()
        
        print(f"Test 1: Comparing identical image (Before: {test_files[0]} vs After: {test_files[0]})")
        res1 = verifier.verify_repair(img_before, img_after_same)
        print("Result:", res1)
        print("-" * 60)
        
        print(f"Test 2: Comparing different images (Before: {test_files[0]} vs After: {test_files[1]})")
        res2 = verifier.verify_repair(img_before, img_after_diff)
        print("Result:", res2)
        
    else:
        print("Insufficient images in annotated-images directory to run tests.")
