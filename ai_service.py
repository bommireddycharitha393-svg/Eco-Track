"""AI recommendation service (Groq LLM) and Carbon Interface API integration."""

import json
import os
import requests


def generate_eco_recommendations(summary: dict) -> dict:
    """Generate personalized sustainability recommendations using Groq LLM, with smart fallback."""
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if api_key and api_key != "your_groq_api_key_here":
        try:
            from groq import Groq

            client = Groq(api_key=api_key)
            prompt = (
                "You are EcoTrack AI, a practical sustainability coach. "
                "Given the user's carbon footprint summary below, return a JSON array of 3 concise, "
                "actionable recommendations. Each item must have keys: 'title', 'category', 'impact_kg', 'tip'.\n\n"
                f"Summary: {json.dumps(summary)}"
            )
            completion = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.5,
                max_tokens=450,
            )
            raw = completion.choices[0].message.content.strip()
            # Extract JSON array if wrapped in markdown fences
            if "```" in raw:
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
            recommendations = json.loads(raw.strip())
            if isinstance(recommendations, list):
                return {"source": "groq_llm", "recommendations": recommendations[:3]}
        except Exception as exc:
            print(f"[AI] Groq API call failed ({exc}); using fallback recommendations.")

    # Smart rule-based fallback when Groq API key is not configured
    by_cat = summary.get("by_category", {})
    top_cat = max(by_cat, key=by_cat.get) if by_cat else "transportation"

    fallback_map = {
        "transportation": [
            {
                "title": "Swap 2 short car trips for walking or cycling",
                "category": "transportation",
                "impact_kg": 2.4,
                "tip": "Trips under 3 km produce the highest per-km emissions when driving a cold engine.",
            },
            {
                "title": "Try public transit once this week",
                "category": "transportation",
                "impact_kg": 1.8,
                "tip": "Taking the bus or train cuts per-passenger emissions by more than half compared to a petrol car.",
            },
            {
                "title": "Combine errands into a single route",
                "category": "transportation",
                "impact_kg": 1.1,
                "tip": "Trip chaining reduces total kilometers driven and avoids extra cold starts.",
            },
        ],
        "food": [
            {
                "title": "Have one plant-based dinner this week",
                "category": "food",
                "impact_kg": 3.5,
                "tip": "Replacing a beef-based meal with a plant-based meal saves ~3.5 kg CO2e.",
            },
            {
                "title": "Choose poultry or fish over red meat",
                "category": "food",
                "impact_kg": 2.8,
                "tip": "Chicken and fish have a fraction of the carbon footprint of beef or lamb.",
            },
            {
                "title": "Plan meals to reduce food waste",
                "category": "food",
                "impact_kg": 1.2,
                "tip": "Wasted food accounts for significant avoidable methane and supply-chain emissions.",
            },
        ],
        "energy": [
            {
                "title": "Unplug idle electronics overnight",
                "category": "energy",
                "impact_kg": 0.9,
                "tip": "Phantom loads from chargers, TVs, and consoles can account for 5–10% of home electricity.",
            },
            {
                "title": "Shift laundry to cold-water cycles",
                "category": "energy",
                "impact_kg": 1.4,
                "tip": "Heating water uses up to 90% of a washing machine's energy.",
            },
            {
                "title": "Adjust thermostat by 1°C",
                "category": "energy",
                "impact_kg": 1.7,
                "tip": "A 1°C adjustment can reduce heating or cooling energy consumption by ~7–10%.",
            },
        ],
    }

    return {
        "source": "smart_fallback",
        "recommendations": fallback_map.get(top_cat, fallback_map["transportation"]),
    }


def verify_with_carbon_interface(electricity_kwh: float) -> dict:
    """Optional verification call to Carbon Interface API for electricity emissions."""
    api_key = os.getenv("CARBON_INTERFACE_API_KEY", "").strip()
    if not api_key or api_key == "your_carbon_interface_api_key_here":
        return {"verified": False, "source": "local_factor", "co2_kg": round(electricity_kwh * 0.475, 3)}

    try:
        resp = requests.post(
            "https://www.carboninterface.com/api/v1/estimates",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "type": "electricity",
                "electricity_unit": "kwh",
                "electricity_value": electricity_kwh,
                "country": "us",
            },
            timeout=6,
        )
        if resp.status_code in (200, 201):
            attrs = resp.json()["data"]["attributes"]
            return {"verified": True, "source": "carbon_interface", "co2_kg": attrs["carbon_kg"]}
    except Exception as exc:
        print(f"[CarbonInterface] Request failed ({exc}); using local factor.")

    return {"verified": False, "source": "local_factor", "co2_kg": round(electricity_kwh * 0.475, 3)}
