package tests

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"pulsevote/internal/config"
	"pulsevote/internal/server"
)

var runID = fmt.Sprintf("%d", time.Now().UnixNano())

func newTestRouter(t *testing.T) http.Handler {
	t.Helper()
	cfg := &config.Config{
		Port:            "0",
		MongoURI:        "mongodb://localhost:27017",
		MongoDB:         "pulsevote_test",
		RedisAddr:       "localhost:6379",
		JWTSecret:       "test-secret",
		JWTExpiry:       time.Hour,
		FrontendOrigins: []string{"http://localhost:5173"},
		RateLimitPerMin: 100000,
	}
	router, err := server.New(cfg)
	if err != nil {
		t.Fatalf("server init failed (is MongoDB/Redis running?): %v", err)
	}
	return router
}

func doJSON(t *testing.T, h http.Handler, method, path, token string, body interface{}, headers map[string]string) (int, map[string]interface{}) {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		_ = json.NewEncoder(&buf).Encode(body)
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	var parsed map[string]interface{}
	_ = json.Unmarshal(rec.Body.Bytes(), &parsed)
	return rec.Code, parsed
}

func TestFullFlow(t *testing.T) {
	h := newTestRouter(t)

	// Register.
	status, reg := doJSON(t, h, http.MethodPost, "/api/auth/register", "", map[string]string{
		"name": "Integration", "email": "it-" + runID + "@example.com", "password": "secret123",
	}, nil)
	if status != http.StatusCreated {
		t.Fatalf("register status = %d, body=%v", status, reg)
	}
	token := reg["data"].(map[string]interface{})["token"].(string)

	// Duplicate registration rejected.
	status, _ = doJSON(t, h, http.MethodPost, "/api/auth/register", "", map[string]string{
		"name": "Dup", "email": "it-" + runID + "@example.com", "password": "secret123",
	}, nil)
	if status != http.StatusBadRequest {
		t.Fatalf("duplicate register status = %d, want 400", status)
	}

	// Unauthorized create rejected.
	status, _ = doJSON(t, h, http.MethodPost, "/api/me/polls", "", map[string]interface{}{
		"question": "Q", "options": []string{"A", "B"},
	}, nil)
	if status != http.StatusUnauthorized {
		t.Fatalf("unauth create status = %d, want 401", status)
	}

	// Valid create.
	status, created := doJSON(t, h, http.MethodPost, "/api/me/polls", token, map[string]interface{}{
		"question": "Best?", "options": []string{"A", "B"},
	}, nil)
	if status != http.StatusCreated {
		t.Fatalf("create status = %d, body=%v", status, created)
	}
	data := created["data"].(map[string]interface{})
	slug := data["slug"].(string)
	id := data["id"].(string)
	options := data["options"].([]interface{})
	optA := options[0].(map[string]interface{})["id"].(string)

	// Invalid option voting rejected.
	status, _ = doJSON(t, h, http.MethodPost, "/api/polls/"+slug+"/vote", "", map[string]interface{}{
		"optionId": "does-not-exist",
	}, map[string]string{"X-Voter-Id": "v1"})
	if status != http.StatusBadRequest {
		t.Fatalf("invalid option status = %d, want 400", status)
	}

	// Valid vote.
	status, voted := doJSON(t, h, http.MethodPost, "/api/polls/"+slug+"/vote", "", map[string]interface{}{
		"optionId": optA,
	}, map[string]string{"X-Voter-Id": "v1"})
	if status != http.StatusOK {
		t.Fatalf("vote status = %d, body=%v", status, voted)
	}
	if voted["data"].(map[string]interface{})["totalVotes"].(float64) != 1 {
		t.Fatalf("total votes after 1 vote != 1")
	}

	// Duplicate vote rejected.
	status, _ = doJSON(t, h, http.MethodPost, "/api/polls/"+slug+"/vote", "", map[string]interface{}{
		"optionId": optA,
	}, map[string]string{"X-Voter-Id": "v1"})
	if status != http.StatusConflict {
		t.Fatalf("duplicate vote status = %d, want 409", status)
	}

	// Close poll (owner).
	status, _ = doJSON(t, h, http.MethodPatch, "/api/me/polls/"+id+"/close", token, nil, nil)
	if status != http.StatusOK {
		t.Fatalf("close status = %d", status)
	}

	// Voting on closed poll rejected.
	status, _ = doJSON(t, h, http.MethodPost, "/api/polls/"+slug+"/vote", "", map[string]interface{}{
		"optionId": optA,
	}, map[string]string{"X-Voter-Id": "v2"})
	if status != http.StatusGone {
		t.Fatalf("vote on closed status = %d, want 410", status)
	}
}

func TestUnauthorizedManagement(t *testing.T) {
	h := newTestRouter(t)

	// Create as owner.
	_, reg := doJSON(t, h, http.MethodPost, "/api/auth/register", "", map[string]string{
		"name": "Owner", "email": "owner-" + runID + "@example.com", "password": "secret123",
	}, nil)
	token := reg["data"].(map[string]interface{})["token"].(string)
	_, created := doJSON(t, h, http.MethodPost, "/api/me/polls", token, map[string]interface{}{
		"question": "Q", "options": []string{"A", "B"},
	}, nil)
	id := created["data"].(map[string]interface{})["id"].(string)

	// Different user cannot close it.
	_, reg2 := doJSON(t, h, http.MethodPost, "/api/auth/register", "", map[string]string{
		"name": "Other", "email": "other-" + runID + "@example.com", "password": "secret123",
	}, nil)
	token2 := reg2["data"].(map[string]interface{})["token"].(string)

	status, _ := doJSON(t, h, http.MethodPatch, "/api/me/polls/"+id+"/close", token2, nil, nil)
	if status != http.StatusForbidden {
		t.Fatalf("non-owner close status = %d, want 403", status)
	}
}
