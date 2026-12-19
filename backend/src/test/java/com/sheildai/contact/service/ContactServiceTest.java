package com.sheildai.contact.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.sheildai.common.exception.ApiException;
import com.sheildai.contact.dto.ContactProperties;
import com.sheildai.contact.dto.ContactRequest;
import com.sheildai.contact.dto.ContactResponse;
import com.sheildai.contact.entity.EmergencyContactEntity;
import com.sheildai.contact.mapper.ContactMapper;
import com.sheildai.contact.repository.EmergencyContactRepository;
import com.sheildai.security.AuthenticatedUser;
import com.sheildai.user.entity.UserEntity;
import com.sheildai.user.repository.UserRepository;
import java.util.Collections;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ContactServiceTest {

    @Mock
    private EmergencyContactRepository contactRepository;

    @Mock
    private UserRepository userRepository;

    private ContactService contactService;
    private UserEntity user;

    @BeforeEach
    void setUp() {
        contactService = new ContactService(
                contactRepository,
                userRepository,
                new ContactMapper(),
                new ContactProperties(3)
        );
        user = new UserEntity("Ananya", "+91 98765 43210", "ananya@sheild.ai", "hash");
        ReflectionTestUtils.setField(user, "id", 1L);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        new AuthenticatedUser(1L, "ananya@sheild.ai"),
                        null,
                        Collections.emptyList()
                )
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void addContactShouldEnforceMaximumOfThreeContactsUnderRowLock() {
        when(userRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(user));
        when(contactRepository.countByUserId(1L)).thenReturn(3L);

        ContactRequest request = new ContactRequest("Priya", "+91 98111 22334", "priya@example.com", "Sister");

        ApiException ex = assertThrows(ApiException.class, () -> contactService.addContact(request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verify(userRepository).findByIdForUpdate(1L);
    }

    @Test
    void updateContactShouldPersistRelationship() {
        EmergencyContactEntity existing = new EmergencyContactEntity(1L, "Priya", "+91 98111 22334", null, "Friend");
        ReflectionTestUtils.setField(existing, "id", 10L);

        when(contactRepository.findByIdAndUserId(10L, 1L)).thenReturn(Optional.of(existing));
        when(contactRepository.save(any(EmergencyContactEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        ContactResponse updated = contactService.updateContact(
                10L,
                new ContactRequest("Priya Nair", "+91 98111 22334", "priya@example.com", "Sister")
        );

        assertEquals("Priya Nair", updated.name());
        assertEquals("Sister", updated.relationship());
        assertEquals("priya@example.com", updated.email());
    }

    @Test
    void deleteContactShouldRejectNonOwnedContact() {
        when(contactRepository.findByIdAndUserId(99L, 1L)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> contactService.deleteContact(99L));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
    }
}
