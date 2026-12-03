import os
import subprocess
import sys
import time
import requests

BASE_URL = os.getenv("BEEHEALTH_API_URL", "http://localhost:8080/api/v1")
USER_EMAIL = os.getenv("BEEHEALTH_EMAIL")
USER_PASSWORD = os.getenv("BEEHEALTH_PASSWORD")

if not USER_EMAIL or not USER_PASSWORD:
    print("[EROARE CONFIG] Setează variabilele de mediu BEEHEALTH_EMAIL și BEEHEALTH_PASSWORD.")
    sys.exit(1)

AUDIO_SCAN_INTERVAL = 1800
TELEMETRY_INTERVAL = 1800
ALERTS_POLL_INTERVAL = 30

TEMP_PATH = "/sys/bus/iio/devices/iio:device0/in_temp_input"
HUM_PATH = "/sys/bus/iio/devices/iio:device0/in_humidityrelative_input"

session = requests.Session()
last_active_alert_ids = None


def get_csrf_header():
    res = session.get(f"{BASE_URL}/auth/csrf", timeout=5)
    res.raise_for_status()
    return {"X-XSRF-TOKEN": res.json().get("token")}


def login():
    headers = get_csrf_header()
    res = session.post(
        f"{BASE_URL}/auth/login",
        json={"email": USER_EMAIL, "password": USER_PASSWORD},
        headers=headers,
        timeout=5
    )
    if res.status_code == 200:
        print(f"[AUTH] Conectat ca {res.json().get('username')}")
        return True
    print(f"[EROARE AUTH] {res.status_code}: {res.text}")
    return False


def get_linked_hive():
    res = session.get(f"{BASE_URL}/hives", timeout=5)
    if res.status_code == 200:
        for h in res.json():
            if h.get("raspberryConnected"):
                return h
    return None


def fetch_active_alerts(hive, force_print=False):
    global last_active_alert_ids
    hive_id = hive["id"]
    res = session.get(f"{BASE_URL}/alerts/hive/{hive_id}", timeout=5)
    if res.status_code == 200:
        active_alerts = [a for a in res.json() if not a.get("resolved")]
        current_ids = tuple(a.get("id") for a in active_alerts)
        if force_print or current_ids != last_active_alert_ids:
            last_active_alert_ids = current_ids
            if not active_alerts:
                print(f"[ALERTE ACTIVE] Stup #{hive_id}: 0 alerte nerezolvate.")
            else:
                print(f"[ALERTE ACTIVE] Stup #{hive_id}: {len(active_alerts)} alertă(e) nerezolvată(e):")
                for a in active_alerts:
                    print(f"  - [{a.get('severity')}] {a.get('alertType')}: {a.get('message')}")
    elif res.status_code in (401, 403):
        print("[AUTH] Sesiune expirată la verificarea alertelor, mă reloghez...")
        login()


def read_sensors():
    for attempt in range(5):
        try:
            with open(TEMP_PATH, "r") as f_temp:
                temp = round(int(f_temp.read().strip()) / 1000.0, 1)
            with open(HUM_PATH, "r") as f_hum:
                hum = round(int(f_hum.read().strip()) / 1000.0, 1)
            return temp, hum
        except OSError as e:
            print(f"[DHT11] Reîncerc citirea ({attempt + 1}/5): {e}")
            time.sleep(2.2)
    raise RuntimeError("Nu s-a putut citi senzorul DHT11 după 5 încercări.")


def send_sensor_data(hive):
    try:
        temp, hum = read_sensors()
    except Exception as e:
        print(f"[EROARE CITIRE SENZOR] {e}")
        return

    hive_id = hive["id"]
    queen_status = hive.get("queenStatus") or "NORMAL"

    headers = get_csrf_header()
    res = session.post(
        f"{BASE_URL}/sensors/{hive_id}",
        json={
            "temperature": temp,
            "humidity": hum,
            "queenStatus": queen_status
        },
        headers=headers,
        timeout=10
    )
    if res.status_code == 200:
        print(f"[SENZORI DHT11] Stup #{hive_id} -> Temp: {temp}°C | Umiditate: {hum}% | Status: {queen_status}")
    elif res.status_code in (401, 403):
        print("[AUTH] Sesiune expirată la telemetrie, mă reloghez...")
        login()
    else:
        print(f"[EROARE SENZORI] {res.status_code}: {res.text}")


def record_and_send(hive, trigger_source="AUTO"):
    hive_id = hive["id"]
    filename = "hive_live.wav"
    print(f"\n[{trigger_source}] Înregistrez 5s pentru stupul #{hive_id}...")
    cmd = [
        "arecord", "-D", "plughw:2,0",
        "-f", "S16_LE", "-r", "16000", "-c", "1",
        "-d", "5", filename
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    headers = get_csrf_header()
    with open(filename, "rb") as f:
        res = session.post(
            f"{BASE_URL}/hives/{hive_id}/analyze-audio",
            files={"file": (filename, f, "audio/wav")},
            headers=headers,
            timeout=25
        )
    if res.status_code == 200:
        data = res.json()
        print(f"[REZULTAT AI] Status: {data.get('status')} | Confidence: {data.get('confidence')} | Alertă creată: {data.get('alertCreated')}")
        fetch_active_alerts(hive, force_print=True)
    elif res.status_code in (401, 403):
        print("[AUTH] Sesiune expirată, mă reloghez...")
        login()
    else:
        print(f"[EROARE AI] {res.status_code}: {res.text}")


if __name__ == "__main__":
    print("=== BeeHealth AI - Nod IoT (Audio CNN + Senzor DHT11) ===")
    if login():
        initial_hive = get_linked_hive()
        if initial_hive:
            send_sensor_data(initial_hive)
            fetch_active_alerts(initial_hive, force_print=True)

        last_audio_scan = time.time()
        last_telemetry_scan = time.time()
        last_alerts_poll = time.time()

        while True:
            try:
                hive = get_linked_hive()
                if hive:
                    now = time.time()

                    cmd_res = session.get(f"{BASE_URL}/hives/{hive['id']}/check-pi-command", timeout=5)
                    if cmd_res.status_code == 200 and cmd_res.json().get("record"):
                        record_and_send(hive, trigger_source="WEB_LIVE")
                        updated_hive = get_linked_hive() or hive
                        send_sensor_data(updated_hive)
                        last_audio_scan = time.time()
                        last_telemetry_scan = time.time()
                        last_alerts_poll = time.time()

                    if now - last_audio_scan >= AUDIO_SCAN_INTERVAL:
                        record_and_send(hive, trigger_source="AUTO_AUDIO_30MIN")
                        last_audio_scan = time.time()

                    if now - last_telemetry_scan >= TELEMETRY_INTERVAL:
                        send_sensor_data(hive)
                        last_telemetry_scan = time.time()

                    if now - last_alerts_poll >= ALERTS_POLL_INTERVAL:
                        fetch_active_alerts(hive)
                        last_alerts_poll = time.time()

                time.sleep(2)
            except KeyboardInterrupt:
                print("\n[STOP] Nod oprit.")
                break
            except Exception as e:
                print(f"[EROARE] {e}")
                time.sleep(5)