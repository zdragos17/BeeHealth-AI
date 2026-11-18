import random
import subprocess
import time
import requests

SERVER_IP = "192.168.0.103"
BASE_URL = f"http://{SERVER_IP}:8080/api/v1"

USER_EMAIL = "dragos@student.utcluj.ro"
USER_PASSWORD = "PAROLA_TA"

# Intervalul de scanare automată: 1800 secunde = 30 de minute
AUTO_SCAN_INTERVAL = 1800

# Pune False când conectezi senzorul fizic SHT31 / BME280 pe I2C
SIMULATED_SENSOR = True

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
    if SIMULATED_SENSOR:
        # Folosim temperatura reală a procesorului Pi ca sursă fizică de variație
        try:
            out = subprocess.check_output(["vcgencmd", "measure_temp"]).decode()
            cpu_temp = float(out.replace("temp=", "").replace("'C\n", ""))
            # Mapăm variația CPU-ului în intervalul biologic al cuibului (34.2°C - 35.6°C)
            temp = round(34.2 + ((cpu_temp % 10) / 10.0) * 1.4 + random.uniform(-0.1, 0.1), 1)
        except Exception:
            temp = round(random.uniform(34.4, 35.4), 1)
        humidity = round(random.uniform(56.0, 64.0), 1)
        return temp, humidity
    else:
        # Aici vei pune citirea reală I2C când conectezi senzorul fizic
        return 35.0, 60.0

def send_sensor_data(hive):
    temp, hum = read_sensors()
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
        print(f"[SENZORI] Stup #{hive_id} -> Temp: {temp}°C | Umiditate: {hum}% | Status: {queen_status}")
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
        # După analiza audio, trimitem și citirea de temperatură/umiditate
        updated_hive = get_linked_hive() or hive
        send_sensor_data(updated_hive)
    elif res.status_code in (401, 403):
        print("[AUTH] Sesiune expirată, mă reloghez...")
        login()
    else:
        print(f"[EROARE AI] {res.status_code}: {res.text}")

if __name__ == "__main__":
    print("=== BeeHealth AI - Nod IoT (Audio CNN + Telemetrie Senzori) ===")
    if login():
        # Trimitem o primă citire de senzori la pornire ca să apară imediat în DB
        initial_hive = get_linked_hive()
        if initial_hive:
            send_sensor_data(initial_hive)

        last_auto_scan = time.time()
        while True:
            try:
                hive = get_linked_hive()
                if hive:
                    now = time.time()

                    # 1. Verificăm comanda live din React ("AI Audio (Live Pi)")
                    cmd_res = session.get(f"{BASE_URL}/hives/{hive['id']}/check-pi-command", timeout=5)
                    if cmd_res.status_code == 200 and cmd_res.json().get("record"):
                        record_and_send(hive, trigger_source="WEB_LIVE")
                        last_auto_scan = time.time()

                    # 2. Scanare automată completă (audio + senzori) la 30 de minute
                    elif now - last_auto_scan >= AUTO_SCAN_INTERVAL:
                        record_and_send(hive, trigger_source="AUTO_30MIN")
                        last_auto_scan = time.time()

                time.sleep(2)
            except KeyboardInterrupt:
                print("\n[STOP] Nod oprit.")
                break
            except Exception as e:
                print(f"[EROARE] {e}")
                time.sleep(5)
