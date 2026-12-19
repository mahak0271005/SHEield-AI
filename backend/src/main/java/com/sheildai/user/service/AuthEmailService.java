package com.sheildai.user.service;

import com.sheildai.common.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Sends registration email OTP messages via Spring's configurable SMTP JavaMailSender.
 * Never logs OTP values.
 */
@Service
public class AuthEmailService {

    private static final Logger log = LoggerFactory.getLogger(AuthEmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String fromAddress;
    private final String mailHost;

    public AuthEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${app.mail.from:}") String fromAddress,
            @Value("${spring.mail.host:}") String mailHost
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.fromAddress = fromAddress;
        this.mailHost = mailHost;
    }

    public void sendRegistrationOtp(String recipientEmail, String recipientName, String otpCode, int expiryMinutes) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailHost == null || mailHost.isBlank() || fromAddress == null || fromAddress.isBlank()) {
            log.warn("SMTP email service is not configured; cannot deliver registration OTP.");
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email verification service is currently unavailable. Account could not be activated."
            );
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress.trim());
            message.setTo(recipientEmail);
            message.setSubject("SHEild AI — Verify your email address");
            message.setText(buildRegistrationOtpBody(recipientName, otpCode, expiryMinutes));

            mailSender.send(message);
        } catch (MailException ex) {
            log.error("Failed to send registration verification email.", ex);
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to deliver verification email right now. Please try again later."
            );
        }
    }

    private String buildRegistrationOtpBody(String recipientName, String otpCode, int expiryMinutes) {
        String safeName = (recipientName == null || recipientName.isBlank()) ? "there" : recipientName.trim();
        return """
                Hello %s,

                Welcome to SHEild AI. Use the verification code below to activate your account:

                %s

                This code expires in %d minutes. If you did not create a SHEild AI account, you can safely ignore this email.

                — SHEild AI Security Team
                """.formatted(safeName, otpCode, expiryMinutes);
    }
}
