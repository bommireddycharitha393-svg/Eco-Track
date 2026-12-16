"""Streak calculation and achievement badge logic for EcoTrack."""

from datetime import datetime, timedelta


BADGE_DEFINITIONS = [
    {
        "id": "first_log",
        "name": "First Step",
        "description": "Logged your very first daily activity.",
        "icon": "🌱",
    },
    {
        "id": "streak_3",
        "name": "3-Day Eco Streak",
        "description": "Logged activities for 3 consecutive days.",
        "icon": "🔥",
    },
    {
        "id": "streak_7",
        "name": "Week Warrior",
        "description": "Logged activities for 7 consecutive days.",
        "icon": "🏆",
    },
    {
        "id": "zero_commute",
        "name": "Green Commuter",
        "description": "Logged a zero-emission trip (walk or bicycle).",
        "icon": "🚲",
    },
    {
        "id": "plant_based",
        "name": "Plant Powered",
        "description": "Logged a vegetarian or vegan meal.",
        "icon": "🥗",
    },
    {
        "id": "under_budget",
        "name": "Budget Master",
        "description": "Stayed under your daily carbon budget.",
        "icon": "💚",
    },
]


def calculate_streak(logs: list[dict]) -> int:
    """Calculate the current consecutive-day logging streak ending today or yesterday."""
    if not logs:
        return 0

    dates = sorted({log["date"] for log in logs if "date" in log}, reverse=True)
    if not dates:
        return 0

    today = datetime.utcnow().date()
    latest = datetime.strptime(dates[0], "%Y-%m-%d").date()

    if (today - latest).days > 1:
        return 0

    streak = 1
    for i in range(1, len(dates)):
        prev_date = datetime.strptime(dates[i - 1], "%Y-%m-%d").date()
        curr_date = datetime.strptime(dates[i], "%Y-%m-%d").date()
        if (prev_date - curr_date).days == 1:
            streak += 1
        else:
            break
    return streak


def evaluate_badges(logs: list[dict], daily_budget: float) -> list[dict]:
    """Return all badges with unlocked status based on user logs and budget."""
    streak = calculate_streak(logs)
    has_zero_commute = any(
        log.get("category") == "transportation"
        and log.get("activity_type") in ("walking", "bicycle")
        for log in logs
    )
    has_plant_based = any(
        log.get("category") == "food"
        and log.get("activity_type") in ("vegetarian_meal", "vegan_meal")
        for log in logs
    )

    # Check if any logged day was under the daily budget
    daily_totals: dict[str, float] = {}
    for log in logs:
        d = log.get("date")
        if d:
            daily_totals[d] = daily_totals.get(d, 0.0) + float(log.get("co2_kg", 0.0))

    has_under_budget = any(total <= daily_budget for total in daily_totals.values())

    unlocked_map = {
        "first_log": len(logs) >= 1,
        "streak_3": streak >= 3,
        "streak_7": streak >= 7,
        "zero_commute": has_zero_commute,
        "plant_based": has_plant_based,
        "under_budget": has_under_budget,
    }

    return [
        {**badge, "unlocked": unlocked_map.get(badge["id"], False)}
        for badge in BADGE_DEFINITIONS
    ]
