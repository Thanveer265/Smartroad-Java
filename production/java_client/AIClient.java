package production.java_client;

import java.io.File;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Standard HTTP Multipart Request Client to verify FastAPI server integration
 * using the built-in Java 11+ HttpClient.
 */
public class AIClient {

    public static void main(String[] args) {
        String testImagePath = "sample_classical_output.jpg"; // Default testing image
        String serverUrl = "http://localhost:8000/predict";

        if (args.length > 0) {
            testImagePath = args[0];
        }
        if (args.length > 1) {
            serverUrl = args[1];
        }

        Path path = Path.of(testImagePath);
        if (!Files.exists(path)) {
            System.err.println("Error: Test image not found at " + path.toAbsolutePath());
            System.err.println("Please run 'python ai/classical_detector.py' first to generate a test image, or pass a valid image path.");
            System.exit(1);
        }

        try {
            System.out.println("Sending test image: " + path.toAbsolutePath() + " to " + serverUrl + "...");
            byte[] fileBytes = Files.readAllBytes(path);
            String boundary = "d58288a06627c88069b485a1637e6868";
            
            byte[] body = buildMultipartBody(fileBytes, path.getFileName().toString(), boundary);

            HttpClient client = HttpClient.newBuilder()
                    .version(HttpClient.Version.HTTP_1_1)
                    .build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(serverUrl))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            System.out.println("FastAPI HTTP Status: " + response.statusCode());
            System.out.println("AI Response Body:");
            System.out.println(response.body());

        } catch (IOException | InterruptedException e) {
            System.err.println("HTTP post failed: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private static byte[] buildMultipartBody(byte[] fileBytes, String filename, String boundary) throws IOException {
        String newline = "\r\n";
        java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();

        String header = "--" + boundary + newline +
                "Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"" + newline + newline;

        baos.write(header.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        baos.write(fileBytes);
        baos.write(newline.getBytes(java.nio.charset.StandardCharsets.UTF_8));

        String footer = "--" + boundary + "--" + newline;
        baos.write(footer.getBytes(java.nio.charset.StandardCharsets.UTF_8));

        return baos.toByteArray();
    }
}
