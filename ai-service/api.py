import os
import tempfile
import librosa
import numpy as np
import tensorflow as tf
from flask import Flask, request, jsonify

app = Flask(__name__)

model = tf.keras.models.load_model('model_albine_medical_smart.keras')


def preprocess_audio(file_path):
    y, sr = librosa.load(file_path, duration=60)
    tgt = int(5 * sr)
    if len(y) < tgt:
        y = librosa.util.fix_length(y, size=tgt)
    spec = librosa.feature.melspectrogram(y=y[:tgt], sr=sr, n_mels=128)
    spec_db = librosa.power_to_db(spec, ref=np.max)
    return np.array([spec_db[..., np.newaxis]])


@app.route('/predict', methods=['POST'])
def predict():
    if 'audio' not in request.files:
        return jsonify({'error': 'Lipseste fisierul audio'}), 400

    file = request.files['audio']

    # Corecția pentru Windows: preluăm file descriptor-ul (fd) și îl închidem instant
    fd, temp_path = tempfile.mkstemp(suffix='.wav')
    os.close(fd)

    try:
        file.save(temp_path)
        batch = preprocess_audio(temp_path)

        preds = model.predict(batch)

        prob_queenless = float(preds[0, 1]) if preds.shape[1] > 1 else float(preds[0, 0])
        is_danger = prob_queenless > 0.50

        return jsonify({
            'status': 'QUEENLESS' if is_danger else 'HEALTHY',
            'confidence': round(prob_queenless, 4)
        }), 200

    finally:
        # Acum Windows va permite ștergerea fișierului
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception as e:
                print(f"Avertisment la ștergere: {e}")


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)