package com.ayushmore.society.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ayushmore.society.service.SocietyRecordService;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final SocietyRecordService records;

    public ReportController(SocietyRecordService records) {
        this.records = records;
    }

    @GetMapping("/summary")
    public Map<String, Long> summary() {
        return records.counts();
    }
}
