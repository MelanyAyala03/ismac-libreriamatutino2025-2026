package com.distribuida.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
// ✅ CORS directo en el controlador para asegurar que funcione
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")
public class ImagenController {

    private static final String UPLOAD_DIR = "uploads/portadas/";

    @PostMapping("/upload-portada")
    public ResponseEntity<Map<String, String>> uploadPortada(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "oldImage", required = false) String oldImage
    ) {
        try {
            Files.createDirectories(Paths.get(UPLOAD_DIR));

            String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
            Path path = Paths.get(UPLOAD_DIR + filename);
            Files.write(path, file.getBytes());

            // Eliminar imagen anterior si existe
            if (oldImage != null && !oldImage.isEmpty()) {
                // oldImage viene como "portadas/archivo.jpg"
                // el archivo real está en "uploads/portadas/archivo.jpg"
                Path oldImagePath = Paths.get("uploads/" + oldImage);
                Files.deleteIfExists(oldImagePath);
            }

            // ✅ Devuelve "portadas/archivo.jpg"
            // El frontend construye: http://localhost:8080/portadas/archivo.jpg
            // WebConfig sirve /portadas/** desde uploads/portadas/
            Map<String, String> response = new HashMap<>();
            response.put("ruta", "portadas/" + filename);
            return ResponseEntity.ok(response);

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Error al subir la imagen: " + e.getMessage()));
        }
    }
}