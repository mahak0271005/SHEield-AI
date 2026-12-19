package com.sheildai.contact.mapper;

import com.sheildai.contact.dto.ContactResponse;
import com.sheildai.contact.entity.EmergencyContactEntity;
import org.springframework.stereotype.Component;

@Component
public class ContactMapper {

    public ContactResponse toResponse(EmergencyContactEntity contact) {
        return new ContactResponse(
                contact.getId(),
                contact.getName(),
                contact.getPhone(),
                contact.getEmail(),
                contact.getRelationship()
        );
    }
}
