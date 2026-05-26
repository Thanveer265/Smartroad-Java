import os
import json
import shutil
import xml.etree.ElementTree as ET

# Source paths
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR = os.path.join(PROJECT_ROOT, "dataset")
IMAGES_DIR = os.path.join(DATASET_DIR, "annotated-images")
SPLITS_FILE = os.path.join(DATASET_DIR, "splits.json")

# Target paths
AI_DIR = os.path.join(PROJECT_ROOT, "ai")
YOLO_DIR = os.path.join(AI_DIR, "dataset")
YAML_FILE = os.path.join(YOLO_DIR, "dataset.yaml")

def create_folders():
    for folder in ["images/train", "images/val", "labels/train", "labels/val"]:
        path = os.path.join(YOLO_DIR, folder)
        os.makedirs(path, exist_ok=True)
    print("YOLOv8 folder structure initialized.")

def convert_coordinates(size, box):
    # size: (width, height), box: (xmin, ymin, xmax, ymax)
    dw = 1.0 / size[0]
    dh = 1.0 / size[1]
    x_center = (box[0] + box[2]) / 2.0
    y_center = (box[1] + box[3]) / 2.0
    w = box[2] - box[0]
    h = box[3] - box[1]
    
    # Normalize coordinates
    x_center = round(x_center * dw, 6)
    y_center = round(y_center * dh, 6)
    w = round(w * dw, 6)
    h = round(h * dh, 6)
    return x_center, y_center, w, h

def convert_xml_to_yolo(xml_filename, target_labels_dir):
    xml_path = os.path.join(IMAGES_DIR, xml_filename)
    if not os.path.exists(xml_path):
        print(f"Warning: Annotation XML not found: {xml_path}")
        return False
        
    try:
        tree = ET.parse(xml_path)
        root = tree.getroot()
        
        # Get dimensions
        size_elem = root.find("size")
        if size_elem is None:
            return False
        width = int(size_elem.find("width").text)
        height = int(size_elem.find("height").text)
        
        if width == 0 or height == 0:
            return False
            
        yolo_lines = []
        for obj in root.findall("object"):
            name = obj.find("name").text
            if name != "pothole":
                continue
                
            bndbox = obj.find("bndbox")
            xmin = float(bndbox.find("xmin").text)
            ymin = float(bndbox.find("ymin").text)
            xmax = float(bndbox.find("xmax").text)
            ymax = float(bndbox.find("ymax").text)
            
            x, y, w, h = convert_coordinates((width, height), (xmin, ymin, xmax, ymax))
            # Pothole class index is 0
            yolo_lines.append(f"0 {x} {y} {w} {h}")
            
        # Write to txt label file
        txt_filename = xml_filename.replace(".xml", ".txt")
        txt_path = os.path.join(target_labels_dir, txt_filename)
        with open(txt_path, "w") as f:
            f.write("\n".join(yolo_lines))
        return True
    except Exception as e:
        print(f"Error processing XML {xml_filename}: {e}")
        return False

def process_split(split_name, xml_files, images_target_dir, labels_target_dir):
    print(f"Processing split '{split_name}' with {len(xml_files)} files...")
    success_count = 0
    
    for xml_file in xml_files:
        # 1. Convert XML to YOLO txt format
        if convert_xml_to_yolo(xml_file, labels_target_dir):
            # 2. Copy the corresponding image
            img_file = xml_file.replace(".xml", ".jpg")
            img_src = os.path.join(IMAGES_DIR, img_file)
            img_dst = os.path.join(images_target_dir, img_file)
            
            if os.path.exists(img_src):
                shutil.copy(img_src, img_dst)
                success_count += 1
            else:
                # Cleanup label file if image doesn't exist
                label_file = xml_file.replace(".xml", ".txt")
                label_path = os.path.join(labels_target_dir, label_file)
                if os.path.exists(label_path):
                    os.remove(label_path)
                print(f"Warning: Image file not found for annotation: {img_src}")
                
    print(f"Split '{split_name}' done. Successfully converted: {success_count}/{len(xml_files)}")

def generate_yaml():
    yaml_content = f"""# SmartRoad Pothole YOLOv8 Dataset Configuration
path: {YOLO_DIR.replace('\\', '/')}  # dataset root dir
train: images/train  # train images (relative to path)
val: images/val      # val images (relative to path)

# Classes
names:
  0: pothole
"""
    with open(YAML_FILE, "w") as f:
        f.write(yaml_content)
    print(f"dataset.yaml generated at {YAML_FILE}")

def main():
    if not os.path.exists(SPLITS_FILE):
        print(f"Error: splits.json not found at {SPLITS_FILE}")
        return
        
    with open(SPLITS_FILE, "r") as f:
        splits = json.load(f)
        
    create_folders()
    
    # Process train split (maps to train folder)
    train_xmls = splits.get("train", [])
    train_img_dir = os.path.join(YOLO_DIR, "images/train")
    train_lbl_dir = os.path.join(YOLO_DIR, "labels/train")
    process_split("train", train_xmls, train_img_dir, train_lbl_dir)
    
    # Process test split (maps to validation folder)
    test_xmls = splits.get("test", [])
    val_img_dir = os.path.join(YOLO_DIR, "images/val")
    val_lbl_dir = os.path.join(YOLO_DIR, "labels/val")
    process_split("val", test_xmls, val_img_dir, val_lbl_dir)
    
    generate_yaml()
    print("Dataset preprocessing complete!")

if __name__ == "__main__":
    main()
