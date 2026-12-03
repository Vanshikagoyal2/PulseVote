package utils

import (
	"crypto/rand"
	"encoding/hex"
)

// GenerateSlug returns a short, URL-safe random identifier for public poll links.
func GenerateSlug() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
