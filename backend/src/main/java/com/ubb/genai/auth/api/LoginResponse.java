package com.ubb.genai.auth.api;

import com.ubb.genai.auth.domain.UserStatus;
import java.util.UUID;

public record LoginResponse(UUID userId, String email, String username, String displayName, UserStatus status) {}
