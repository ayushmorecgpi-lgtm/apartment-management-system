package com.ayushmore.society.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ayushmore.society.entity.SocietyRecord;

public interface SocietyRecordRepository extends JpaRepository<SocietyRecord, Long> {
    List<SocietyRecord> findByModuleOrderByUpdatedAtDesc(String module);
}
