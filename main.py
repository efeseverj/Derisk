import os
import json
import requests
from dotenv import load_dotenv


def main() -> None:
    load_dotenv()
    api_url = os.getenv("API_URL")

    if not api_url:
        raise RuntimeError("API_URL bulunamadı. .env dosyanı kontrol et.")

    # ✅ TEST PAYLOAD (hocanın verdiği API şemasına uygun)
    payload = {
        "linguistic_scale": "7_point",
        "n_hazard": 2,
        "v": 0.5,
        "pec_weight": [0.3641, 0.3369, 0.2989],
        "expert_weight": [0.66, 0.34],
        "expert_evaluations": [
            [
                {"hazard_id": "FM1", "occurrence": "M", "severity": "ML", "detection": "MH"},
                {"hazard_id": "FM2", "occurrence": "L", "severity": "ML", "detection": "L"}
            ],
            [
                {"hazard_id": "FM1", "occurrence": "H", "severity": "VH", "detection": "MH"},
                {"hazard_id": "FM2", "occurrence": "M", "severity": "M", "detection": "L"}
            ]
        ]
    }

    print(f"POST {api_url}")
    print("Gönderilen payload:")
    print(json.dumps(payload, ensure_ascii=False, indent=2))

    try:
        r = requests.post(api_url, json=payload, timeout=30)
        print("\nStatus Code:", r.status_code)

        # API JSON döndürüyorsa
        try:
            data = r.json()
            print("Response (JSON):")
            print(json.dumps(data, ensure_ascii=False, indent=2))
        except Exception:
            print("Response (Text):")
            print(r.text)

        # Basit başarı kontrolü
        if r.status_code >= 400:
            raise RuntimeError("API hata döndü. Status code 400+")
        else:
            print("\n✅ Test başarılı: API cevap verdi.")

    except requests.exceptions.Timeout:
        raise RuntimeError("⏱️ Timeout: API çok geç cevap verdi veya erişilemiyor.")
    except requests.exceptions.ConnectionError:
        raise RuntimeError("🌐 ConnectionError: İnternet/VPN/DNS/API URL kontrol edin.")


if __name__ == "__main__":
    main()
