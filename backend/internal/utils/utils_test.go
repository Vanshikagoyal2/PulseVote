package utils

import (
	"testing"
	"time"
)

func TestHashAndCheckPassword(t *testing.T) {
	hash, err := HashPassword("secret123")
	if err != nil {
		t.Fatalf("hash failed: %v", err)
	}
	if hash == "secret123" {
		t.Fatal("password was stored in plaintext")
	}
	if !CheckPassword(hash, "secret123") {
		t.Fatal("correct password rejected")
	}
	if CheckPassword(hash, "wrong") {
		t.Fatal("wrong password accepted")
	}
}

func TestGenerateAndParseJWT(t *testing.T) {
	secret := "test-secret"
	token, err := GenerateJWT(secret, "user-123", time.Hour)
	if err != nil {
		t.Fatalf("generate failed: %v", err)
	}
	sub, err := ParseJWT(secret, token)
	if err != nil {
		t.Fatalf("parse failed: %v", err)
	}
	if sub != "user-123" {
		t.Fatalf("subject mismatch: %s", sub)
	}
}

func TestParseJWTRejectsExpired(t *testing.T) {
	token, _ := GenerateJWT("secret", "u1", -time.Minute)
	if _, err := ParseJWT("secret", token); err == nil {
		t.Fatal("expired token was accepted")
	}
}

func TestParseJWTRejectsWrongSecret(t *testing.T) {
	token, _ := GenerateJWT("secret-a", "u1", 0)
	if _, err := ParseJWT("secret-b", token); err == nil {
		t.Fatal("token with wrong secret was accepted")
	}
}

func TestParseJWTRejectsGarbage(t *testing.T) {
	if _, err := ParseJWT("secret", "not-a-token"); err == nil {
		t.Fatal("garbage token was accepted")
	}
}

func TestGenerateSlugUnique(t *testing.T) {
	seen := make(map[string]bool)
	for i := 0; i < 1000; i++ {
		s := GenerateSlug()
		if len(s) != 16 {
			t.Fatalf("unexpected slug length: %d", len(s))
		}
		if seen[s] {
			t.Fatalf("duplicate slug generated: %s", s)
		}
		seen[s] = true
	}
}
