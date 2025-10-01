# PCB Vision

End-to-end PCB defect detection demo consisting of a FastAPI inference server and a React (Vite) dashboard. The backend serves live webcam inference, image uploads, and metrics. The frontend consumes those APIs to render a production-style UI for the inspection cell.

## Repository Layout

```
.
??? app.py                 # FastAPI application with YOLOv8 inference endpoints
??? requirements.txt       # Python dependencies for the backend
??? yolov8n.pt             # Bundled YOLOv8n checkpoint (?6.5 MB)
??? pcb-vision-ui/         # React + Vite frontend (TailwindCSS, Recharts)
??? .gitignore             # Ignores venvs, build artifcats, etc.
```

## Prerequisites

- Python 3.12+ (GPU users should match the CUDA wheel for PyTorch)
- Node.js 20+ and npm or pnpm (for Vite dev server)
- Git (for version control & pushing to GitHub)
- A webcam if you want to exercise realtime detection (`/webcam`)

> **Torch wheel:** The repo pins `torch==2.5.1` which works on CPU out of the box. If you have a CUDA-capable GPU, install the matching wheel from [https://pytorch.org](https://pytorch.org) instead of the default `pip install` to leverage acceleration.

## Backend Setup (FastAPI)

```bash
# create & activate a virtual environment
python -m venv .venv
.\.venv\Scripts\activate  # on Windows
source .venv/bin/activate   # on macOS/Linux

# install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# run the API
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

Key endpoints:
- `GET /webcam` ? MJPEG stream of annotated frames.
- `POST /api/predict_image` ? run inference on an uploaded file.
- `GET /api/metrics`, `/api/events`, `/api/reports`, `/api/trends/*` ? JSON for the dashboard.

## Frontend Setup (Vite + React)

```bash
cd pcb-vision-ui
npm install
npm run dev
```

The dev server defaults to `http://localhost:5173`. Ensure the FastAPI server is running on `http://localhost:8000` (or update `src/api.js`).

### Build for Production

```bash
npm run build
npm run preview
```

Static assets are emitted to `pcb-vision-ui/dist`.

## Running Everything Together

1. Start the FastAPI server (`uvicorn app:app --reload`).
2. In a second terminal, run `npm run dev` inside `pcb-vision-ui`.
3. Open the frontend (default `http://localhost:5173`). The dashboard reads metrics, snapshots, and reports from the backend.

If you only need an HTML preview of the webcam stream without the full React app, open `index.js` in a browser while the backend is running.

## Preparing for GitHub

1. **Initialize Git (once):**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: PCB vision demo"
   ```
2. **Create a repo on GitHub** (via the web UI). Copy the provided remote URL.
3. **Add remote & push:**
   ```bash
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```

`.gitignore` already excludes local artifacts (virtual env, build outputs, cached frames). Do **not** commit your local `.venv/` directory; the new machine only needs `requirements.txt`.

## Cloning On A New Machine

```bash
git clone https://github.com/<your-username>/<repo-name>.git pcb-vision
cd pcb-vision
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
cd pcb-vision-ui
npm install
```

After dependencies install, follow the run steps above. The YOLOv8 checkpoint (`yolov8n.pt`) ships with the repo so inference works offline.

## Troubleshooting

- **Torch wheel fails:** Install a CPU-only wheel: `pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu`.
- **OpenCV camera issues:** Verify your camera index in `SETTINGS["camera_index"]`. Use `SETTINGS["recording"] = True` via `POST /api/recording` to update stats.
- **CORS errors from frontend:** Ensure the backend is reachable at the host configured in `pcb-vision-ui/src/api.js`. Adjust `allow_origins` in `app.py` for production.

Happy inspecting!
