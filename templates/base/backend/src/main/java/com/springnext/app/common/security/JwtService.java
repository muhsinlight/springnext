package com.springnext.app.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey key;
    private final Duration expiration;

    public JwtService(
            @Value("${springnext.jwt.secret}") String secret,
            @Value("${springnext.jwt.expiration:PT24H}") Duration expiration
    ) {
        if (secret == null || !secret.matches("(?i)[0-9a-f]{64}")) {
            throw new IllegalStateException("JWT_SECRET must contain exactly 64 hexadecimal characters.");
        }
        this.key = Keys.hmacShaKeyFor(HexFormat.of().parseHex(secret));
        this.expiration = expiration;
    }

    public String issue(UUID userId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(userId.toString())
                .issuedAt(java.util.Date.from(now))
                .expiration(java.util.Date.from(now.plus(expiration)))
                .signWith(key)
                .compact();
    }

    public UUID parseSubject(String token) {
        Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
        return UUID.fromString(claims.getSubject());
    }
}
