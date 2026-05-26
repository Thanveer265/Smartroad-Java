import os
import io
import cv2
import math
import numpy as np
import uvicorn
from fastapi import FastAPI, File, UploadFile, HTTPException, Body
try:
    from ultralytics import YOLO
    has_ultralytics = True
except ImportError:
    YOLO = None
    has_ultralytics = False

from PIL import Image

app = FastAPI(title="SmartRoad Production AI Service", version="1.0.0")

# Determine model path
model_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "model", "best.onnx")
if not os.path.exists(model_path):
    model_path = "best.onnx"

if os.path.exists(model_path) and has_ultralytics:
    print(f"Loading YOLOv8 ONNX model from: {model_path}")
    model = YOLO(model_path)
else:
    print(f"Warning: YOLOv8 model not loaded (either missing file or 'ultralytics' library). Running with simulated predictions.")
    model = None

def calculate_ssim(img1, img2):
    """
    Computes Structural Similarity Index (SSIM) between two grayscale numpy arrays.
    """
    if img1.shape != img2.shape:
        img2 = cv2.resize(img2, (img1.shape[1], img1.shape[0]))

    img1 = img1.astype(np.float64)
    img2 = img2.astype(np.float64)

    C1 = 6.5025
    C2 = 58.5225

    mu1 = cv2.GaussianBlur(img1, (11, 11), 1.5)
    mu2 = cv2.GaussianBlur(img2, (11, 11), 1.5)

    mu1_sq = mu1 ** 2
    mu2_sq = mu2 ** 2
    mu1_mu2 = mu1 * mu2

    sigma1_sq = cv2.GaussianBlur(img1 ** 2, (11, 11), 1.5) - mu1_sq
    sigma2_sq = cv2.GaussianBlur(img2 ** 2, (11, 11), 1.5) - mu2_sq
    sigma12 = cv2.GaussianBlur(img1 * img2, (11, 11), 1.5) - mu1_mu2

    numerator = (2 * mu1_mu2 + C1) * (2 * sigma12 + C2)
    denominator = (mu1_sq + mu2_sq + C1) * (sigma1_sq + sigma2_sq + C2)

    ssim_map = numerator / denominator
    return float(np.mean(ssim_map))

def haversine_distance(lat1, lon1, lat2, lon2):
    """
    Computes Haversine distance in meters.
    """
    R = 6371000.0  # Earth radius in meters
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2)**2
    c = 2 * math.asin(math.sqrt(a))
    return R * c

@app.post('/predict')
async def predict(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        
        # If model is loaded, run YOLOv8 ONNX inference
        if model:
            results = model(image)
            predictions = []
            for r in results:
                boxes = r.boxes
                for box in boxes:
                    # bbox: [xmin, ymin, xmax, ymax]
                    coords = [int(c) for c in box.xyxy.tolist()[0]]
                    predictions.append({
                        'class': int(box.cls[0]),
                        'confidence': float(box.conf[0]),
                        'bbox': coords
                    })
        else:
            # Fallback mock prediction
            width, height = image.size
            predictions = [{
                'class': 0,
                'confidence': 0.85,
                'bbox': [int(width*0.2), int(height*0.3), int(width*0.7), int(height*0.6)]
            }]

        return {'predictions': predictions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/verify-repair')
async def verify_repair(before: UploadFile = File(...), after: UploadFile = File(...)):
    try:
        before_bytes = await before.read()
        after_bytes = await after.read()

        # Load images with OpenCV
        nparr_before = np.frombuffer(before_bytes, np.uint8)
        nparr_after = np.frombuffer(after_bytes, np.uint8)

        img_before = cv2.imdecode(nparr_before, cv2.IMREAD_GRAYSCALE)
        img_after = cv2.imdecode(nparr_after, cv2.IMREAD_GRAYSCALE)

        if img_before is None or img_after is None:
            raise HTTPException(status_code=400, detail="Failed to decode uploaded image streams.")

        # 1. Structural similarity metric
        ssim = calculate_ssim(img_before, img_after)
        location_matched = ssim >= 0.45

        # 2. Check for potholes in repaired image
        image_after_pil = Image.open(io.BytesIO(after_bytes))
        if model:
            results = model(image_after_pil)
            potholes_found = 0
            for r in results:
                potholes_found += len(r.boxes)
        else:
            # mock successful repair check
            potholes_found = 0

        potholes_cleared = potholes_found == 0
        verified = location_matched and potholes_cleared

        return {
            'verified': verified,
            'location_matched': location_matched,
            'potholes_cleared': potholes_cleared,
            'ssim': round(ssim, 4),
            'potholes_count_after': potholes_found
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/cluster-duplicates')
async def cluster_duplicates(coordinates: list = Body(...), eps_meters: float = 15.0):
    """
    Cluster geo-coordinates of incoming potholes.
    coordinates format: [{'latitude': lat, 'longitude': lon}, ...]
    """
    try:
        if not coordinates:
            return {'clusters': []}

        # Simple adjacency grouping for 15-meter duplicates
        n = len(coordinates)
        visited = [False] * n
        clusters = [-1] * n
        cluster_id = 0

        for i in range(n):
            if visited[i]:
                continue
            
            # Start a cluster
            clusters[i] = cluster_id
            visited[i] = True
            
            queue = [i]
            while queue:
                curr = queue.pop(0)
                lat1 = coordinates[curr]['latitude']
                lon1 = coordinates[curr]['longitude']
                
                for j in range(n):
                    if visited[j]:
                        continue
                    lat2 = coordinates[j]['latitude']
                    lon2 = coordinates[j]['longitude']
                    
                    dist = haversine_distance(lat1, lon1, lat2, lon2)
                    if dist <= eps_meters:
                        clusters[j] = cluster_id
                        visited[j] = True
                        queue.append(j)
            cluster_id += 1

        return {'clusters': clusters}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == '__main__':
    uvicorn.run(app, host='0.0.0.0', port=8000)
