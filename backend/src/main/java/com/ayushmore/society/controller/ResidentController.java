package com.ayushmore.society.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ayushmore.society.service.SocietyRecordService;

@RestController
@RequestMapping("/api/residents")
public class ResidentController {

    private final SocietyRecordService records;

    public ResidentController(SocietyRecordService records) {
        this.records = records;
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        return records.list("residents");
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@PathVariable Long id) {
        return records.get("residents", id);
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody Map<String, Object> resident) {
        return records.create("residents", resident);
    }

    @DeleteMapping("/{id}")
    public String delete(@PathVariable Long id) {
        records.delete("residents", id);
        return "Resident deleted successfully";
    }
}
