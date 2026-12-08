package com.ayushmore.society.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ayushmore.society.entity.SocietyRecord;
import com.ayushmore.society.repository.SocietyRecordRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class SocietyRecordService {

    private static final Set<String> MODULES = Set.of(
            "residents", "buildings-flats", "maintenance-bills", "payments",
            "complaints", "visitors", "notices", "staff");
    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {};

    private final SocietyRecordRepository records;
    private final ObjectMapper objectMapper;

    public SocietyRecordService(SocietyRecordRepository records, ObjectMapper objectMapper) {
        this.records = records;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(String module) {
        validateModule(module);
        List<Map<String, Object>> results = new ArrayList<>();
        for (SocietyRecord record : records.findByModuleOrderByUpdatedAtDesc(module)) {
            results.add(toMap(record));
        }
        return results;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> get(String module, Long id) {
        validateModule(module);
        SocietyRecord record = records.findById(id)
                .filter(item -> item.getModule().equals(module))
                .orElseThrow(() -> new IllegalArgumentException("Record not found"));
        return toMap(record);
    }

    @Transactional
    public Map<String, Object> create(String module, Map<String, Object> payload) {
        validateModule(module);
        Map<String, Object> values = clean(payload);
        SocietyRecord relatedRecord = null;
        if ("payments".equals(module)) {
            relatedRecord = recordBillPayment(values);
            if (relatedRecord != null) {
                values.put("billId", relatedRecord.getId());
            }
        }

        SocietyRecord record = new SocietyRecord(module, serialize(values));
        record.setRelatedRecord(relatedRecord);
        return toMap(records.save(record));
    }

    @Transactional
    public Map<String, Object> update(String module, Long id, Map<String, Object> payload) {
        validateModule(module);
        SocietyRecord record = records.findById(id)
                .filter(item -> item.getModule().equals(module))
                .orElseThrow(() -> new IllegalArgumentException("Record not found"));
        Map<String, Object> current = toMap(record);
        current.putAll(clean(payload));
        if ("visitors".equals(module) && "Exited".equals(current.get("status"))) {
            Object exit = current.get("exit");
            if (exit == null || exit.toString().isBlank() || "—".equals(exit)) {
                current.put("exit", LocalDateTime.now()
                        .format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm")));
            }
        }
        record.setPayload(serialize(current));
        return toMap(records.save(record));
    }

    @Transactional
    public void delete(String module, Long id) {
        validateModule(module);
        SocietyRecord record = records.findById(id)
                .filter(item -> item.getModule().equals(module))
                .orElseThrow(() -> new IllegalArgumentException("Record not found"));
        records.delete(record);
    }

    @Transactional(readOnly = true)
    public Map<String, Long> counts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (String module : MODULES) {
            counts.put(module, (long) records.findByModuleOrderByUpdatedAtDesc(module).size());
        }
        return counts;
    }

    private SocietyRecord recordBillPayment(Map<String, Object> payment) {
        BigDecimal amount;
        try {
            amount = new BigDecimal(String.valueOf(payment.get("amount")));
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("Payment amount must be numeric");
        }
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero");
        }

        Object flat = payment.get("flat");
        if (flat == null || flat.toString().isBlank()) {
            throw new IllegalArgumentException("Flat number is required to record a payment");
        }
        String resident = String.valueOf(payment.getOrDefault("resident", "")).trim();
        for (SocietyRecord bill : records.findByModuleOrderByUpdatedAtDesc("maintenance-bills")) {
            Map<String, Object> values = toMap(bill);
            if (!flat.toString().equals(values.get("flat"))
                    || !residentMatches(resident, values.get("resident"))) {
                continue;
            }
            if ("Paid".equals(values.get("status"))) {
                throw new IllegalArgumentException("This maintenance bill has already been paid");
            }
            BigDecimal billAmount;
            try {
                billAmount = new BigDecimal(String.valueOf(values.get("amount")));
            } catch (NumberFormatException exception) {
                throw new IllegalArgumentException("The matching bill has an invalid amount");
            }
            if (amount.compareTo(billAmount) != 0) {
                throw new IllegalArgumentException("Payment must match the outstanding bill amount");
            }
            values.put("status", "Paid");
            bill.setPayload(serialize(values));
            return records.save(bill);
        }
        return null;
    }

    private static boolean residentMatches(String paymentResident, Object billResident) {
        if (paymentResident.isBlank() || billResident == null || billResident.toString().isBlank()) {
            return true;
        }
        return paymentResident.equalsIgnoreCase(billResident.toString().trim());
    }

    private static Map<String, Object> clean(Map<String, Object> input) {
        if (input == null) {
            throw new IllegalArgumentException("Record payload is required");
        }
        Map<String, Object> values = new LinkedHashMap<>(input);
        values.remove("id");
        values.remove("billId");
        values.remove("password");
        return values;
    }

    private Map<String, Object> toMap(SocietyRecord record) {
        try {
            Map<String, Object> result = objectMapper.readValue(record.getPayload(), MAP_TYPE);
            result.put("id", record.getId());
            if (record.getRelatedRecord() != null) {
                result.put("billId", record.getRelatedRecord().getId());
            }
            return result;
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Stored society record is invalid", exception);
        }
    }

    private String serialize(Map<String, Object> value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new IllegalArgumentException("Record contains values that cannot be stored", exception);
        }
    }

    private static void validateModule(String module) {
        if (module == null || !MODULES.contains(module.toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Unknown record module");
        }
    }
}
