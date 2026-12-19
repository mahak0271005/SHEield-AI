package com.sheildai.contact.repository;

import com.sheildai.contact.entity.EmergencyContactEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmergencyContactRepository extends JpaRepository<EmergencyContactEntity, Long> {

    List<EmergencyContactEntity> findAllByUserIdOrderByIdAsc(Long userId);

    Optional<EmergencyContactEntity> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}
