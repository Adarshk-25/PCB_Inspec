from fastapi import FastAPI
from fastapi.responses import HTMLResponse, StreamingResponse, JSONResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
import cv2
import torch
import time
from collections import deque
from ultralyticsplus import YOLO
from collections import deque, defaultdict
from fastapi import File, UploadFile
import numpy as np
import base64
import cv2



# allow safe globals for torch 2.6+
torch.serialization.add_safe_globals([torch.nn.modules.container.Sequential])

app = FastAPI()

# CORS for React dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # tighten later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Load model
model = YOLO("keremberke/yolov8m-pcb-defect-segmentation")

# ── In-memory state
stats = {
    "total_inspected": 0,
    "defects_total": 0,
    "defect_rate": 0.0,
    "yield_rate": 100.0,
    "avg_cycle_time": 0.0,
}
defect_counts = {}                 # {class_name: count}
event_log = deque(maxlen=50)       # recent detections
last_frame_path = "last_frame.jpg" # for /api/snapshot

# detection/runtime settings
SETTINGS = {
    "det_thresh": 0.85,    # not used yet, but reserved for future
    "conf_thresh": 0.50,   # ignore detections below this confidence
    "recording": False,    # when False, we don't update stats/logs
    "camera_index": 0,     # default camera (0 = laptop webcam)
}
## Report
reports = deque(maxlen=200)    # recent inspection reports
_frame = {"i": 0, "defects": 0, "conf_sum": 0.0, "seen": 0}  # rolling aggregator
SETTINGS["frames_per_report"] = 30  # rough "one board every N frames"
# ── Homepage (optional)
@app.get("/", response_class=HTMLResponse)
def home():
    return """
    <html>
      <head><title>PCB Defect Detection</title></head>
      <body style="background:#111; color:#fff; text-align:center; font-family:sans-serif;">
        <h1>PCB Defect Detection</h1>
        <a href="/webcam" style="color:cyan;">Start Webcam Detection</a>
      </body>
    </html>
    """
## Added Report and other 
def update_from_result(res, elapsed_s: float):
    # cycle time
    stats["total_inspected"] += 1
    n = stats["total_inspected"]
    stats["avg_cycle_time"] = (stats["avg_cycle_time"] * (n - 1) + elapsed_s) / max(n, 1)

    # detections
    dets = 0
    names = getattr(res, "names", {})
    boxes = getattr(res, "boxes", None)
    if boxes is not None and len(boxes) > 0:
        for i in range(len(boxes)):
            try:
                cls_id = int(boxes.cls[i].item())
                conf   = float(boxes.conf[i].item())
            except Exception:
                cls_id = int(boxes.cls[i])
                conf   = float(boxes.conf[i])

            if conf < SETTINGS["conf_thresh"]:
                continue

            label = names.get(cls_id, f"class_{cls_id}")
            dets += 1
            defect_counts[label] = defect_counts.get(label, 0) + 1
            event_log.append({
                "time": time.strftime("%H:%M:%S"),
                "label": label,
                "confidence": round(conf, 3),
            })
            _frame["conf_sum"] += conf
            _frame["seen"] += 1

    stats["defects_total"] += dets
    if stats["total_inspected"] > 0:
        stats["defect_rate"] = (stats["defects_total"] / stats["total_inspected"]) * 100.0
        stats["yield_rate"]  = max(0.0, 100.0 - stats["defect_rate"])

    # ---- per-board report every N frames
    _frame["i"] += 1
    if _frame["i"] % SETTINGS["frames_per_report"] == 0:
        ts = time.strftime("%Y-%m-%d %H:%M:%S")
        conf_avg = (_frame["conf_sum"] / max(_frame["seen"], 1)) if _frame["seen"] else 0.99
        report = {
            "id": f"RPT-{time.strftime('%Y%m%d-%H%M%S')}",
            "ts": ts,
            "machine": "INS-001",
            "defects": _frame["defects"],   # will be 0 unless you also increment it below
            "confidence": round(conf_avg, 3),
            "status": "FAILED" if dets > 0 else "PASSED",
            "snapshot_url": "/api/snapshot",
        }
        # if you prefer "defects in this slice", record dets:
        report["defects"] = dets
        reports.appendleft(report)
        _frame.update({"defects": 0, "conf_sum": 0.0, "seen": 0})

# ── Helper: update state from one model result
def update_from_result(res, elapsed_s: float):
    # update totals / cycle time
    stats["total_inspected"] += 1
    n = stats["total_inspected"]
    stats["avg_cycle_time"] = (stats["avg_cycle_time"] * (n - 1) + elapsed_s) / max(n, 1)

    dets = 0
    names = getattr(res, "names", {})
    boxes = getattr(res, "boxes", None)

    if boxes is not None and len(boxes) > 0:
        for i in range(len(boxes)):
            try:
                cls_id = int(boxes.cls[i].item())
                conf   = float(boxes.conf[i].item())
            except Exception:
                # fallback if tensors behave differently
                cls_id = int(boxes.cls[i])
                conf   = float(boxes.conf[i])

            if conf < SETTINGS["conf_thresh"]:
                continue

            label = names.get(cls_id, f"class_{cls_id}")
            dets += 1
            defect_counts[label] = defect_counts.get(label, 0) + 1
            event_log.append({
                "time": time.strftime("%H:%M:%S"),
                "label": label,
                "confidence": round(conf, 3),
            })

    stats["defects_total"] += dets
    if stats["total_inspected"] > 0:
        stats["defect_rate"] = (stats["defects_total"] / stats["total_inspected"]) * 100.0
        stats["yield_rate"]  = max(0.0, 100.0 - stats["defect_rate"])

# ── Video stream (updates stats only when recording == True)
def gen_frames():
    cap = cv2.VideoCapture(0)
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break

            t0 = time.perf_counter()
            results = model.predict(frame, verbose=False)
            res = results[0]
            annotated = res.plot()
            elapsed = time.perf_counter() - t0

            if SETTINGS.get("recording", False):
                update_from_result(res, elapsed)

            # keep a snapshot for /api/snapshot
            try:
                cv2.imwrite(last_frame_path, annotated)
            except Exception:
                pass

            ret, buf = cv2.imencode(".jpg", annotated)
            if not ret:
                continue
            yield (b"--frame\r\n"
                   b"Content-Type: image/jpeg\r\n\r\n" + buf.tobytes() + b"\r\n")
    finally:
        cap.release()

@app.get("/webcam")
def webcam():
    return StreamingResponse(gen_frames(), media_type="multipart/x-mixed-replace; boundary=frame")

# ── JSON APIs for the UI
@app.get("/api/metrics")
def get_metrics():
    return JSONResponse(stats)

@app.get("/api/defect_breakdown")
def get_defect_breakdown():
    return JSONResponse(defect_counts)

@app.get("/api/events")
def get_events():
    return JSONResponse(list(event_log))

@app.get("/api/snapshot")
def api_snapshot():
    return FileResponse(last_frame_path, media_type="image/jpeg", filename="snapshot.jpg")

# settings
@app.get("/api/settings")
def api_get_settings():
    return JSONResponse(SETTINGS)

@app.post("/api/recording")
async def api_set_recording(payload: dict):
    # expects { "recording": true/false }
    rec = bool(payload.get("recording", False))
    SETTINGS["recording"] = rec
    return JSONResponse({"recording": SETTINGS["recording"]})

@app.get("/api/reports")
def api_reports():
    return JSONResponse(list(reports))

@app.get("/api/trends/hourly")
def trends_hourly():
    # Build from existing reports by hour (last 24h style)
    counts = defaultdict(lambda: {"hour": "", "pass": 0, "fail": 0})
    for r in list(reports):
        # hour from "YYYY-MM-DD HH:MM:SS"
        hour = r["ts"][11:13] if len(r["ts"]) >= 13 else "00"
        d = counts[hour]
        d["hour"] = hour
        if r["defects"] > 0 or r["status"] == "FAILED":
            d["fail"] += 1
        else:
            d["pass"] += 1
    data = [counts[h] for h in sorted(counts.keys())]
    return JSONResponse(data)

@app.get("/api/trends/weekly")
def trends_weekly():
    # simple demo trend; you can replace with real weekly buckets
    rate = stats["defect_rate"] / 100.0
    return JSONResponse([
        {"week": "W1", "defect_rate": max(0.02, rate * 1.0)},
        {"week": "W2", "defect_rate": max(0.02, rate * 0.9)},
        {"week": "W3", "defect_rate": max(0.02, rate * 0.85)},
        {"week": "W4", "defect_rate": max(0.02, rate * 0.8)},
    ])

@app.post("/api/predict_image")
async def api_predict_image(file: UploadFile = File(...)):
    """
    Accepts an uploaded image file, runs detection, and returns:
    {
      "detections": [{"label": str, "confidence": float, "box": [x1,y1,x2,y2]}, ...],
      "image": "<base64-jpg>"
    }
    """
    # read -> numpy -> BGR image
    data = await file.read()
    nparr = np.frombuffer(data, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        return JSONResponse({"error": "Could not decode image"}, status_code=400)

    # run model
    results = model.predict(img, verbose=False)[0]
    annotated = results.plot()

    # build detections
    dets = []
    names = getattr(results, "names", {})
    boxes = getattr(results, "boxes", None)
    if boxes is not None and len(boxes) > 0:
        for i in range(len(boxes)):
            try:
                cls_id = int(boxes.cls[i].item())
                conf   = float(boxes.conf[i].item())
                xyxy   = boxes.xyxy[i].tolist()
            except Exception:
                cls_id = int(boxes.cls[i])
                conf   = float(boxes.conf[i])
                xyxy   = boxes.xyxy[i].tolist()
            dets.append({
                "label": names.get(cls_id, f"class_{cls_id}"),
                "confidence": round(conf, 3),
                "box": [round(float(x), 2) for x in xyxy],
            })

    # encode annotated image to base64
    ok, buf = cv2.imencode(".jpg", annotated)
    if not ok:
        return JSONResponse({"error": "Encoding failed"}, status_code=500)
    b64 = base64.b64encode(buf.tobytes()).decode("utf-8")

    return {"detections": dets, "image": b64}