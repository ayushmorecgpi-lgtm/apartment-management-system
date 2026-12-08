package com.ayushmore.society.controller;

import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HomeController {

    @GetMapping("/health")
    public Map<String,String> health() {
        return Map.of(
            "application", "Apartment Society Management",
            "status", "Running"
        );
    }
}
