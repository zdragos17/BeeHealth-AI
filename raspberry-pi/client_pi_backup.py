import subprocess
import time
import requests

SERVER_IP = "192.168.0.104"
BASE_URL = f"http://{SERVER_IP}:8080/api/v1"

USER_EMAIL = "dragos@student.utcluj.ro"
USER_PASSWORD = "caine1234"

# Intervalul de scanare automată: 1800 secunde = 30 de minute
AUTO_SCAN_INTERVAL = 1800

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

def record_and_send(hive_id, trigger_source="AUTO"):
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
    print("=== BeeHealth AI - Nod IoT (Live Web + Scanare automată la 30 min) ===")
    if login():
        last_auto_scan = time.time()
        while True:
            try:
                hive = get_linked_hive()
                if hive:
                    now = time.time()

                    # 1. Verificăm dacă ai apăsat butonul "AI Audio (Live Pi)" în React
                    cmd_res = session.get(f"{BASE_URL}/hives/{hive['id']}/check-pi-command", timeout=5)
                    if cmd_res.status_code == 200 and cmd_res.json().get("record"):
                        record_and_send(hive["id"], trigger_source="WEB_LIVE")
                        last_auto_scan = time.time()

                    # 2. Altfel, dacă au trecut 30 de minute, face scanare automată singur
                    elif now - last_auto_scan >= AUTO_SCAN_INTERVAL:
                        record_and_send(hive["id"], trigger_source="AUTO_30MIN")
                        last_auto_scan = time.time()

                time.sleep(2)
            except KeyboardInterrupt:
                print("\n[STOP] Nod oprit.")
                break
            except Exception as e:
                print(f"[EROARE] {e}")
                time.sleep(5)
