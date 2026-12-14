package com.sheildai.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Base application exception carrying an explicit HTTP status code.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}

