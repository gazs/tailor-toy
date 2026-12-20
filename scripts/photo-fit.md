# Local photo fitting

Run these commands from the repository root to install MediaPipe assets locally.

```sh
mkdir -p photo-fit.local
curl -fsSL https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task -o photo-fit.local/pose.task
curl -fsSL https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.22-rc.20250304.tgz -o photo-fit.local/vision.tgz
tar -xzf photo-fit.local/vision.tgz -C photo-fit.local
```

Run `npm run dev` and open /photo-fit.html. Save a profile before opening drape in the same browser origin. Load it from the figure panel.

