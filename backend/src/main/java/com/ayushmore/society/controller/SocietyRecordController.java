package com.ayushmore.society.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ayushmore.society.service.SocietyRecordService;

@RestController
@RequestMapping("/api/records/{module}")
public class SocietyRecordController {

    private final SocietyRecordService records;

    public SocietyRecordController(SocietyRecordService records) {
        this.records = records;
    }

    @GetMapping
    public List<Map<String, Object>> list(@PathVariable String module) {
        return records.list(module);
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@PathVariable String module, @PathVariable Long id) {
        return records.get(module, id);
    }

    @PostMapping
    public Map<String, Object> create(
            @PathVariable String module,
            @RequestBody Map<String, Object> payload) {
        return records.create(module, payload);
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(
            @PathVariable String module,
            @PathVariable Long id,
            @RequestBody Map<String, Object> payload) {
        return records.update(module, id, payload);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable String module, @PathVariable Long id) {
        records.delete(module, id);
    }
}
