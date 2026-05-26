# SmartRoad: Android CameraX & TensorFlow Lite Integration Guide

This guide details how to integrate the exported TensorFlow Lite (`best_float16.tflite`) model into the SmartRoad Android Citizen Application using **CameraX** for real-time video frame analysis.

---

## 1. Project Dependencies

Add the following to your app-level `build.gradle` file:

```groovy
dependencies {
    // CameraX Core and Lifecycle
    def camerax_version = "1.3.1"
    implementation "androidx.camera:camera-core:${camerax_version}"
    implementation "androidx.camera:camera-camera2:${camerax_version}"
    implementation "androidx.camera:camera-lifecycle:${camerax_version}"
    implementation "androidx.camera:camera-view:${camerax_version}"

    // TensorFlow Lite
    implementation "org.tensorflow:tensorflow-lite:2.14.0"
    implementation "org.tensorflow:tensorflow-lite-gpu:2.14.0" // Recommended for high performance
    implementation "org.tensorflow:tensorflow-lite-support:0.4.4"
}
```

---

## 2. Model Input & Output Specifications

YOLOv8 Nano exported to TFLite has the following signature:
- **Input Tensor**: `[1, 640, 640, 3]` (RGB values normalized to `0.0f - 1.0f`).
- **Output Tensor**: `[1, 5, 8400]` where the 5 values represent:
  - `[0, 1, 2, 3]`: Bounding box `[x_center, y_center, width, height]` (pixels on 640x640 grid).
  - `[4]`: Pothole class confidence score.

---

## 3. Real-Time CameraX Frame Analyzer

Create the `PotholeImageAnalyzer` to process preview frames on the fly:

```kotlin
package com.smartroad.detection

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Matrix
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import org.tensorflow.lite.DataType
import org.tensorflow.lite.Interpreter
import org.tensorflow.lite.gpu.GpuDelegate
import org.tensorflow.lite.support.common.ops.NormalizeOp
import org.tensorflow.lite.support.image.ImageProcessor
import org.tensorflow.lite.support.image.TensorImage
import org.tensorflow.lite.support.image.ops.ResizeOp
import java.io.FileInputStream
import java.nio.MappedByteBuffer
import java.nio.channels.FileChannel

class PotholeImageAnalyzer(
    context: Context,
    private val confidenceThreshold: Float = 0.25f,
    private val onPotholesDetected: (List<DetectionResult>) -> Unit
) : ImageAnalysis.Analyzer {

    private var tfliteInterpreter: Interpreter? = null
    private val modelInputSize = 640

    init {
        // Load the TFLite model with GPU acceleration fallback
        val options = Interpreter.Options()
        try {
            val gpuDelegate = GpuDelegate()
            options.addDelegate(gpuDelegate)
        } catch (e: Exception) {
            // Fall back to CPU threads if GPU delegate creation fails
            options.setNumThreads(4)
        }
        
        tfliteInterpreter = Interpreter(loadModelFile(context, "best_float16.tflite"), options)
    }

    private fun loadModelFile(context: Context, modelPath: String): MappedByteBuffer {
        val fileDescriptor = context.assets.openFd(modelPath)
        val inputStream = FileInputStream(fileDescriptor.fileDescriptor)
        val fileChannel = inputStream.channel
        val startOffset = fileDescriptor.startOffset
        val declaredLength = fileDescriptor.declaredLength
        return fileChannel.map(FileChannel.MapMode.READ_ONLY, startOffset, declaredLength)
    }

    override fun analyze(imageProxy: ImageProxy) {
        val bitmap = imageProxy.toBitmap() ?: {
            imageProxy.close()
            return
        }()

        // Apply rotation based on camera orientation
        val rotationDegrees = imageProxy.imageInfo.rotationDegrees
        val rotatedBitmap = if (rotationDegrees != 0) {
            val matrix = Matrix().apply { postRotate(rotationDegrees.toFloat()) }
            Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        } else {
            bitmap
        }

        // 1. Preprocess: Resize and Normalize image to [1, 640, 640, 3] Float32
        val imageProcessor = ImageProcessor.Builder()
            .add(ResizeOp(modelInputSize, modelInputSize, ResizeOp.Method.BILINEAR))
            .add(NormalizeOp(0.0f, 255.0f)) // Normalizes pixels to 0.0 - 1.0
            .build()

        var tensorImage = TensorImage(DataType.FLOAT32)
        tensorImage.load(rotatedBitmap)
        tensorImage = imageProcessor.process(tensorImage)

        // 2. Allocate output buffer: [1, 5, 8400]
        val outputBuffer = Array(1) { Array(5) { FloatArray(8400) } }

        // 3. Run TFLite Inference
        tfliteInterpreter?.run(tensorImage.buffer, outputBuffer)

        // 4. Post-process: Decode Bounding Boxes & Confidence
        val detections = decodeYOLOv8Output(outputBuffer[0], rotatedBitmap.width, rotatedBitmap.height)
        
        // Pass results up to UI thread
        onPotholesDetected(detections)

        // Must close the image frame to avoid blocking the pipeline
        imageProxy.close()
    }

    private fun decodeYOLOv8Output(
        output: Array<FloatArray>, 
        imageWidth: Int, 
        imageHeight: Int
    ): List<DetectionResult> {
        val candidateBoxes = mutableListOf<DetectionResult>()
        
        // Output format: output[0] = x_centers, output[1] = y_centers, output[2] = widths, output[3] = heights, output[4] = confidence
        val numPredictions = 8400
        
        for (i in 0 until numPredictions) {
            val confidence = output[4][i]
            if (confidence >= confidenceThreshold) {
                val cx = output[0][i]
                val cy = output[1][i]
                val w = output[2][i]
                val h = output[3][i]

                // Map coordinates back to source bitmap size (input size is 640x640)
                val scaleX = imageWidth.toFloat() / modelInputSize
                val scaleY = imageHeight.toFloat() / modelInputSize

                // Convert center bounds to left/top/right/bottom coordinates
                val left = (cx - w / 2f) * scaleX
                val top = (cy - h / 2f) * scaleY
                val right = (cx + w / 2f) * scaleX
                val bottom = (cy + h / 2f) * scaleY

                candidateBoxes.add(
                    DetectionResult(
                        boundingBox = android.graphics.RectF(left, top, right, bottom),
                        confidence = confidence
                    )
                )
            }
        }

        // Run Non-Maximum Suppression (NMS) to clear overlapping boxes
        return runNMS(candidateBoxes)
    }

    private fun runNMS(boxes: List<DetectionResult>): List<DetectionResult> {
        val sorted = boxes.sortedByDescending { it.confidence }.toMutableList()
        val selected = mutableListOf<DetectionResult>()

        while (sorted.isNotEmpty()) {
            val first = sorted.first()
            selected.add(first)
            sorted.removeAt(0)
            
            val iterator = sorted.iterator()
            while (iterator.hasNext()) {
                val next = iterator.next()
                if (calculateIoU(first.boundingBox, next.boundingBox) > 0.45f) {
                    iterator.remove()
                }
            }
        }
        return selected
    }

    private fun calculateIoU(boxA: android.graphics.RectF, boxB: android.graphics.RectF): Float {
        val intersectionLeft = maxOf(boxA.left, boxB.left)
        val intersectionTop = maxOf(boxA.top, boxB.top)
        val intersectionRight = minOf(boxA.right, boxB.right)
        val intersectionBottom = minOf(boxA.bottom, boxB.bottom)

        val intersectionArea = maxOf(0f, intersectionRight - intersectionLeft) * 
                             maxOf(0f, intersectionBottom - intersectionTop)

        val areaA = (boxA.right - boxA.left) * (boxA.bottom - boxA.top)
        val areaB = (boxB.right - boxB.left) * (boxB.bottom - boxB.top)

        return intersectionArea / (areaA + areaB - intersectionArea)
    }
}

data class DetectionResult(
    val boundingBox: android.graphics.RectF,
    val confidence: Float
)
```

---

## 4. UI Rendering Overlays

To draw the detection bounding boxes in real-time, create a custom `OverlayView` overlaid directly on top of the CameraX `PreviewView`:

```kotlin
package com.smartroad.ui

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.util.AttributeSet
import android.view.View
import com.smartroad.detection.DetectionResult

class OverlayView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0
) : View(context, attrs, defStyleAttr) {

    private var results: List<DetectionResult> = emptyList()
    
    private val boxPaint = Paint().apply {
        color = Color.RED
        style = Paint.Style.STROKE
        strokeWidth = 6.0f
    }
    
    private val textPaint = Paint().apply {
        color = Color.WHITE
        textSize = 40f
        style = Paint.Style.FILL
    }
    
    private val textBackgroundPaint = Paint().apply {
        color = Color.RED
        style = Paint.Style.FILL
    }

    fun setResults(newResults: List<DetectionResult>) {
        results = newResults
        invalidate() // Request redraw on UI thread
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        for (res in results) {
            val rect = res.boundingBox
            // Draw rectangle bounding box
            canvas.drawRect(rect, boxPaint)
            
            // Draw label background and percentage confidence
            val label = "POTHOLE ${(res.confidence * 100).toInt()}%"
            canvas.drawRect(rect.left, rect.top - 50f, rect.left + 350f, rect.top, textBackgroundPaint)
            canvas.drawText(label, rect.left + 15f, rect.top - 15f, textPaint)
        }
    }
}
```

---

## 5. Summary of Scanner Lifecycle Steps

1. **Ask for Camera Permissions**: Ensure standard dynamic permissions are granted.
2. **Bind Camera Lifecycle**: Connect CameraX `ProcessCameraProvider` to the active activity/fragment lifecycle.
3. **Configure ImageAnalysis Use-case**: Set target output resolution to `640x640` or `1280x720` in `STRATEGY_KEEP_RATIO`. Set the backpressure strategy to `STRATEGY_KEEP_ONLY_LATEST`.
4. **Set Custom Analyzer**: Assign `PotholeImageAnalyzer` to process outgoing frames.
5. **Feed View Overlay**: On completion of each inference pass, call `overlayView.setResults(detections)`.
