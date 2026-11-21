import subprocess
import time
import requests

SERVER_IP = "192.168.0.101"
BASE_URL = f"http://{SERVER_IP}:8080/api/v1"

USER_EMAIL = "dragos@student.utcluj.ro"
USER_PASSWORD = "caine1234"

AUDIO_SCAN_INTERVAL = 1800
TELEMETRY_INTERVAL = 1800

TEMP_PATH = "/sys/bus/iio/devices/iio:device0/in_temp_input"
HUM_PATH = "/sys/bus/iio/devices/iio:device0/in_humidityrelative_input"

session = requests.Session()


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

        last_audio_scan = time.time()
        last_telemetry_scan = time.time()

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

                    if now - last_audio_scan >= AUDIO_SCAN_INTERVAL:
                        record_and_send(hive, trigger_source="AUTO_AUDIO_30MIN")
                        last_audio_scan = time.time()

                    if now - last_telemetry_scan >= TELEMETRY_INTERVAL:
                        send_sensor_data(hive)
                        last_telemetry_scan = time.time()

                time.sleep(2)
            except KeyboardInterrupt:
                print("\n[STOP] Nod oprit.")
                break
            except Exception as e:
                print(f"[EROARE] {e}")
                time.sleep(5)
