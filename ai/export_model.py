import sys
import os

try:
    from ultralytics import YOLO
except ImportError:
    print("Error: The 'ultralytics' package is not installed. Please run: pip install ultralytics")
    sys.exit(1)

def export_pipeline(pytorch_model_path):
    """
    Exports a PyTorch YOLOv8 checkpoint (.pt) to ONNX and TFLite formats.
    """
    if not os.path.exists(pytorch_model_path):
        print(f"Error: Model checkpoint not found at: {pytorch_model_path}")
        return
        
    print(f"Initializing YOLOv8 exporter with checkpoint: {pytorch_model_path}...")
    model = YOLO(pytorch_model_path)

    # 1. Export to ONNX (Backend Java integration)
    print("\n[Step 1] Exporting to ONNX format (for Spring Boot ONNX Runtime)...")
    try:
        onnx_file = model.export(format="onnx", opset=12, simplify=True)
        print(f"✓ ONNX export complete: {onnx_file}")
    except Exception as e:
        print(f"✗ ONNX export failed: {e}")

    # 2. Export to TFLite (Android mobile client integration)
    print("\n[Step 2] Exporting to TFLite (Float16 quantized for high FPS mobile CPU)...")
    try:
        tflite_file = model.export(format="tflite", half=True)
        print(f"✓ TFLite export complete: {tflite_file}")
    except Exception as e:
        print(f"✗ TFLite export failed: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        export_pipeline(sys.argv[1])
    else:
        print("SmartRoad Model Exporter Workflow Utility")
        print("Usage: python export_model.py <path_to_best.pt>")
        print("\nExample: python export_model.py runs/detect/train/weights/best.pt")
