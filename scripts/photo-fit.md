# Local photo fitting

Run these commands from the repository root to install MediaPipe assets locally.

```sh
mkdir -p photo-fit.local
curl -fsSL https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task -o photo-fit.local/pose.task
curl -fsSL https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.22-rc.20250304.tgz -o photo-fit.local/vision.tgz
tar -xzf photo-fit.local/vision.tgz -C photo-fit.local
```

Run `npm run dev` and open /photo-fit.html. Save a profile before opening drape in the same browser origin. Load it from the figure panel.


## Camera experiment

Choose a rotation and signed angle, then **Fit synthetic views**. The front has the selected rotation and the side has its opposite. **Correct camera angles** reruns the same pair with or without fitting yaw, pitch, roll and distance. With correction off the camera stays level at two statures away. Image translation and, when tape measurements are supplied, scale are fitted in both modes. The standard and fitted contours use the same final camera angles. The worker saves only the body parameters to Figures.

The camera aims at mid-height and normalises by apparent height, so focal length cancels. Camera distance is a perspective parameter, not a reliable range measurement. Landmark orientation from the shoulders and hips provides a soft constraint on uploaded images. There is no gravity sensor input. Left-facing side views are unsupported.

Run `node scripts/camera-bench.mjs` for 18 pairs with and without correction, or pass an axis such as `roll`. The synthetic renderer samples a denser version of the same surface as the solver. It supplies known stature and girths without landmark hints. The outline error measures sampled image edges converted to approximate mm using stature. The shape error averages absolute errors in stance, upper back roundness, abdomen and lower abdomen. The test isolates projection effects on one mannequin. It does not test segmentation, clothing, real camera calibration or accuracy on independent bodies.
