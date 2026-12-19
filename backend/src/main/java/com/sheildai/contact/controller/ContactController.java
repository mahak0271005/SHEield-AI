package com.sheildai.contact.controller;

import com.sheildai.common.response.ApiResponse;
import com.sheildai.contact.dto.ContactRequest;
import com.sheildai.contact.dto.ContactResponse;
import com.sheildai.contact.service.ContactService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for managing user-owned trusted emergency contacts (maximum 3 per user).
 */
@RestController
@RequestMapping("/api/contacts")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ContactResponse>> addContact(@Valid @RequestBody ContactRequest request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Trusted contact added.", contactService.addContact(request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ContactResponse>>> listContacts() {
        return ResponseEntity.ok(ApiResponse.ok("Trusted contacts retrieved.", contactService.listContacts()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ContactResponse>> getContact(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Trusted contact retrieved.", contactService.getContact(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ContactResponse>> updateContact(
            @PathVariable Long id,
            @Valid @RequestBody ContactRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Trusted contact updated.", contactService.updateContact(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteContact(@PathVariable Long id) {
        contactService.deleteContact(id);
        return ResponseEntity.ok(ApiResponse.ok("Trusted contact deleted.", null));
    }
}
