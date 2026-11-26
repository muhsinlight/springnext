package com.springnext.app.common.response;

import java.time.Instant;

public record ApiResponse<T>(String status, String message, String code, T data, Instant timestamp) {

    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>("success", "Request completed", "OK", data, Instant.now());
    }

    public static ApiResponse<Void> error(String message, String code, Object data) {
        return new ApiResponse<>("error", message, code, null, Instant.now());
    }
}
