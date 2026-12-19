package com.sheildai.contact.service;

import com.sheildai.common.exception.ApiException;
import com.sheildai.contact.dto.ContactProperties;
import com.sheildai.contact.dto.ContactRequest;
import com.sheildai.contact.dto.ContactResponse;
import com.sheildai.contact.entity.EmergencyContactEntity;
import com.sheildai.contact.mapper.ContactMapper;
import com.sheildai.contact.repository.EmergencyContactRepository;
import com.sheildai.security.SecurityUtils;
import com.sheildai.user.repository.UserRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages trusted emergency contacts with strict ownership checks and a
 * concurrency-safe maximum limit per user.
 */
@Service
public class ContactService {

    private final EmergencyContactRepository contactRepository;
    private final UserRepository userRepository;
    private final ContactMapper contactMapper;
    private final ContactProperties contactProperties;

    public ContactService(
            EmergencyContactRepository contactRepository,
            UserRepository userRepository,
            ContactMapper contactMapper,
            ContactProperties contactProperties
    ) {
        this.contactRepository = contactRepository;
        this.userRepository = userRepository;
        this.contactMapper = contactMapper;
        this.contactProperties = contactProperties;
    }

    /**
     * Adds a trusted contact while holding a pessimistic write lock on the owning user row
     * so concurrent requests cannot bypass the maximum contact limit.
     */
    @Transactional
    public ContactResponse addContact(ContactRequest request) {
        Long userId = SecurityUtils.getCurrentUserId();

        userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User account not found."));

        long currentCount = contactRepository.countByUserId(userId);
        if (currentCount >= contactProperties.maxPerUser()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You can add a maximum of " + contactProperties.maxPerUser() + " trusted contacts."
            );
        }

        EmergencyContactEntity contact = new EmergencyContactEntity(
                userId,
                request.name().trim(),
                request.phone().trim(),
                normalizeOptional(request.email()),
                normalizeOptional(request.relationship())
        );

        return contactMapper.toResponse(contactRepository.save(contact));
    }

    @Transactional(readOnly = true)
    public List<ContactResponse> listContacts() {
        Long userId = SecurityUtils.getCurrentUserId();
        return contactRepository.findAllByUserIdOrderByIdAsc(userId).stream()
                .map(contactMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ContactResponse getContact(Long contactId) {
        Long userId = SecurityUtils.getCurrentUserId();
        EmergencyContactEntity contact = findOwnedContact(contactId, userId);
        return contactMapper.toResponse(contact);
    }

    @Transactional
    public ContactResponse updateContact(Long contactId, ContactRequest request) {
        Long userId = SecurityUtils.getCurrentUserId();
        EmergencyContactEntity contact = findOwnedContact(contactId, userId);

        contact.setName(request.name().trim());
        contact.setPhone(request.phone().trim());
        contact.setEmail(normalizeOptional(request.email()));
        contact.setRelationship(normalizeOptional(request.relationship()));

        return contactMapper.toResponse(contactRepository.save(contact));
    }

    @Transactional
    public void deleteContact(Long contactId) {
        Long userId = SecurityUtils.getCurrentUserId();
        EmergencyContactEntity contact = findOwnedContact(contactId, userId);
        contactRepository.delete(contact);
    }

    private EmergencyContactEntity findOwnedContact(Long contactId, Long userId) {
        return contactRepository.findByIdAndUserId(contactId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Trusted contact not found."));
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
