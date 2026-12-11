"""API tests: auth, profile, rounds and strategy, with the LLM call stubbed out."""

import backend.api.routes.strategy as strategy_route

HOLE = {"par": 4, "yardage": 385, "hazards": [{"type": "water", "location": "left of the fairway"}], "wind": "10 mph into"}


def test_root(client):
    assert client.get("/").status_code == 200


def test_register_then_login_returns_working_token(client, user):
    email, password, _ = user
    r = client.post("/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {r.json()['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_duplicate_email_is_rejected(client, user):
    email, _, _ = user
    r = client.post("/auth/register", json={"email": email, "password": "another-password"})
    assert r.status_code == 400


def test_wrong_password_is_rejected(client, user):
    email, _, _ = user
    r = client.post("/auth/login", json={"email": email, "password": "wrong"})
    assert r.status_code == 401


def test_missing_or_bad_token_is_401(client):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer not-a-jwt"}).status_code == 401
    assert client.get("/rounds").status_code == 401


def test_profile_starts_empty_and_updates(client, user):
    _, _, h = user
    assert client.get("/profile", headers=h).json()["handicap"] is None
    body = {"handicap": 14, "club_ranges": {"driver": 240, "7i": 150}, "club_confidence": {"driver": 3, "7i": 4}}
    r = client.put("/profile", headers=h, json=body)
    assert r.status_code == 200
    saved = client.get("/profile", headers=h).json()
    assert saved["handicap"] == 14
    assert saved["club_ranges"] == {"driver": 240, "7i": 150}


def test_rounds_are_saved_and_private_to_their_owner(client, user):
    _, _, h = user
    r = client.post(
        "/rounds",
        headers=h,
        json={
            "course_name": "Test Links",
            "holes": [{"hole_number": 1, "strategy": {"teebox": "driver"}, "feedback_rating": 4}],
            "round_feedback_text": "Missed left all day",
        },
    )
    assert r.status_code == 200, r.text
    assert r.json()["course_name"] == "Test Links"
    assert [x["id"] for x in client.get("/rounds", headers=h).json()] == [r.json()["id"]]

    other = client.post("/auth/register", json={"email": "someone-else@example.com", "password": "pw-other-1"})
    other_h = {"Authorization": f"Bearer {other.json()['access_token']}"}
    assert client.get("/rounds", headers=other_h).json() == []


def test_feedback_rating_must_be_1_to_5(client, user):
    _, _, h = user
    r = client.post("/rounds", headers=h, json={"course_name": "Test Links", "holes": [{"hole_number": 1, "strategy": {}, "feedback_rating": 9}]})
    assert r.status_code == 422


def test_strategy_returns_the_generated_plan(client, user, monkeypatch):
    _, _, h = user
    plan = {
        "teebox_strategy": {"club": "3-wood", "target": "right-center", "reasoning": "Water left; take it out of play."},
        "fairway_strategy": {"club": "8-iron", "target": "middle of the green", "reasoning": "Long side is safe."},
    }

    async def fake_generate(profile, request, handicap, feedback_summary=None):
        assert request.yardage == 385
        return plan

    monkeypatch.setattr(strategy_route, "generate_hole_strategy_simple", fake_generate)
    r = client.post("/strategy", headers=h, json=HOLE)
    assert r.status_code == 200
    assert r.json()["teebox_strategy"]["club"] == "3-wood"
    assert r.json()["chip_strategy"] is None


def test_strategy_failure_is_an_error_not_a_fake_plan(client, user, monkeypatch):
    _, _, h = user

    async def failing_generate(*args, **kwargs):
        raise RuntimeError("provider said: invalid api key sk-secret")

    monkeypatch.setattr(strategy_route, "generate_hole_strategy_simple", failing_generate)
    r = client.post("/strategy", headers=h, json=HOLE)
    assert r.status_code == 502
    assert "sk-secret" not in r.text
