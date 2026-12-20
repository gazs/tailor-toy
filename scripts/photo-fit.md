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

The camera aims at mid-height and normalises by apparent height, so focal length cancels. Camera distance is a perspective parameter, not a reliable range measurement. Landmark orientation from the shoulders and hips provides a soft constraint on uploaded images. File uploads contain no tilt reading. The optional portrait capture path supplies one reading per image. Left-facing side views are unsupported.

Run `node scripts/camera-bench.mjs` for the original 18 pairs with and without correction (no tilt reading or second search), or pass an axis such as `roll`. The synthetic renderer samples a denser version of the same surface as the solver. It supplies known stature and girths without landmark hints. The outline error measures sampled image edges converted to approximate mm using stature. The shape error averages absolute errors in stance, upper back roundness, abdomen and lower abdomen. The test isolates projection effects on one mannequin. It does not test segmentation, clothing, real camera calibration or accuracy on independent bodies.

## Random figure recovery

Open /figure-recovery.html in the development server. Select a row and a point to inspect a fit. Figure numbers start at 1 and correspond to CSV id + 1. The inspection view projects both torsos with identical level cameras. The recorded outline error uses the original target views and the fitted cameras.

Reproduce from the repository root with `node scripts/figure-recovery.mjs` followed by `node scripts/figure-report.mjs`. The first script bundles the fitter at launch and runs up to five workers. It writes a temporary JSON lines file named figure-recovery.local. The second checks coverage and sorts the 300 records by id before writing scripts/figure-results.csv.

Seed 20261220 determines a separate sequence for each figure. These uniform ranges in inches exercise the controls and do not represent a population distribution.

| Input | Range |
| --- | --- |
| Height | 63–76 |
| Chest | 34–46 |
| Waist | Chest − 8 to chest + 1 |
| Seat | Chest − 1 to chest + 4 |
| Stance | −1.5 to +1.5 |
| Upper back roundness | −0.8 to +0.8 |
| Chest depth and seat fullness | −1 to +1 each |
| Waist height | Default outside leg ±1.25, with the opposite change to nape-to-waist |
| Back waist gap | 1–3 |
| Abdomen projection | −1 to +1.5 |
| Lower abdomen fullness | −0.75 to +1.5 |

The fitter receives exact height, chest, waist and seat. Each view has its own distance between 1.5 and 3 statures. Every third trial has level cameras. In the other two groups each angle in each view is drawn separately within ±5° or ±15°. The fitter always estimates camera orientation without landmark hints. Comparing groups describes different random figures rather than paired changes in the same people.

Errors compare recovered settings in mm against the generating parameters. Default errors compare the chart settings before optimisation against the same targets. The original and fitted body share the same model, with 36 and 20 angular subdivisions per half-section respectively. No photos, segmentation, clothing or pose changes between views are simulated. Camera angles in the CSV use degrees and distances use stature units.


## Measuring camera tilt

On a portrait phone with a secure browser origin, expand **Capture with phone tilt** and start the front camera. The live preview and saved frame have the same unmirrored orientation. Face the right edge of the preview for the profile. Hold the phone upright at mid-body height, keep the person centred and still, and capture the front, then the right-facing side profile. Each shot uses a recent orientation event. Tilt is estimated from the device orientation rotation matrix in the [W3C specification](https://www.w3.org/TR/orientation-event/). A rear camera aligned with the phone chassis and a portrait-native device are assumed. The permission prompt, orientation support and camera availability depend on the browser. Localhost on a desktop is not a phone-accessible deployment.

**Use tilt readings when available** applies a soft constraint to pitch and roll. The single synthetic demo supplies exact angles for this toggle. Ordinary file inputs have no readings. The benchmark supplies noisy angles only. **Correct camera angles** must be enabled for either source of tilt to be used.

When the first fit misses the outline by more than 0.8 mm on average, the fitter tries starting the side camera from the other direction. Both solutions are scored on the same silhouette residuals and constraints. The 0.8 mm trigger was chosen after inspecting this set, so improvements are exploratory. A difference of more than 10 mm in the resulting stance settings triggers a manual review message. Neither threshold has been validated on customers.

## Reproducing the paired comparisons

Run these commands after the original recovery run. The first two extra runs isolate the effect of one change each. The third combines both. The optional `--reuse` flag on retry runs reuses first-pass results below the threshold. Use it only for first-pass files generated with the same fitter and seed.

```sh
node scripts/figure-recovery.mjs --tilt
node scripts/figure-recovery.mjs --retry
node scripts/figure-recovery.mjs --tilt --retry
node scripts/figure-report.mjs tilt-recovery.local
node scripts/figure-report.mjs retry-figure-recovery.local
node scripts/figure-report.mjs retry-tilt-recovery.local
```

Noisy readings add independent uniform offsets from −1° to +1° to pitch and roll in each image, round the sum to whole degrees, then clamp to ±15°. Distance, yaw and body settings remain withheld. The report checks each trial against the original figure and camera inputs before exporting it. This tests sensitivity to a simulated reference, not the accuracy of any phone.

## Live alignment

Roll and pitch come from the phone. Yaw is a visual estimate of how far the torso has turned from the requested view. The browser uses the shoulder and hip axes from MediaPipe world landmarks, accounting for phone tilt. A right-facing profile and a square front view each have a target of 0° in their own view. The preview refreshes pose estimates roughly three times per second and closes its camera and model when capture stops.

The green guides use ±2° for pitch and roll and ±5° for yaw. These are experimental capture targets, not established accuracy bounds. Hidden landmarks or a shoulder/hip disagreement over 20° suppress the yaw reading. The final fit estimates yaw again from the captured image. No compass bearing is needed.

Yaw turns green after three consecutive pose estimates within ±5°, spanning at most 5° and no more than 750 ms apart. Pitch and roll must remain within ±2°. You can still capture manually if the yaw guide is unavailable.

## Simulated yaw

After the paired tilt runs above, run the following from the repository root.

```sh
node scripts/figure-recovery.mjs --yaw
node scripts/figure-report.mjs retry-yaw-recovery.local
node scripts/yaw-stability.mjs
```

Open [the paired yaw comparison](/figure-recovery.html?method=yaw). Each front and side view has a simulated torso heading bias with a standard deviation of 2° and independent 10 mm noise per landmark coordinate. In 10% of views a hip is hidden. In another 10% the shoulder line turns 30° relative to the hips. These are arbitrary stress conditions. They do not measure MediaPipe accuracy.

The fitter used 480 of 600 single-image readings and withheld all 120 hidden or twisted examples. With the same figures, cameras, tilt readings and retry rule, mean absolute setting error went from 2.704 to 2.670 mm. All eight settings were within 10 mm for 231 figures, up from 227. Only 148 figures improved on average.

The separate live preview check holds the phone level and samples 100 three-frame sequences per degree from −15° to 15° in both views. Bias persists across frames. With visible, untwisted landmarks, false green lights fell from 264 to 75 out of 3,200 off-target sequences. On-target green lights also fell from 1,355 to 982 out of 1,760 at the third frame. This measures a single decision after three frames, not the chance of eventually getting a green light.

## MediaPipe yaw on rendered images

With the local model installed and Vite running, run `node scripts/mediapipe-yaw.mjs http://127.0.0.1:5192` (substitute your Vite origin). Open [/mediapipe-yaw.html](/mediapipe-yaw.html) to inspect the results. The report redraws the meshes and reads saved predictions from the CSV. Figure numbers in the UI start at 1 and CSV IDs start at 0.

The inputs are the first 30 accepted figures in ID order from the seeded recovery run. Each is rendered as a dress form and with approximate head and arm geometry. The level perspective camera is two statures away. Each 432 × 768 image goes through the preview's local Pose Landmarker in IMAGE mode. Only the requested view and world landmarks go to assessYaw. The rendered angle is withheld. Positive yaw turns the front towards image left and the right-facing profile towards the camera.

The test uses single frames, fixed lighting and a plain background. It measures the complete landmark-to-yaw calculation on these meshes. It cannot establish real customer accuracy or how often the live three-frame check will pass. Consistent bias can survive that check.

## Arm position check

Run `node scripts/arm-check.mjs http://127.0.0.1:5192` with the same setup. All 30 bodies retain the same head. Each is rendered square to the front and right profile, with no arms, arms down, then arms angled outward by about 13.5° in the front projection. These are simple tapered mannequin arms with a slight forward bend below the elbow. The down position can intersect the torso on wider bodies.

In `scripts/arm-check.csv`, each signed delta is the average change in projected width over 35.5–42.5% of image stature below the crown, relative to that body's unoccluded rendered outline. The exact column uses the rasterized geometry and the mask column uses MediaPipe segmentation. Both use the same profile extraction as the fitter. Positive means wider. Values are scaled by known height, so these are silhouette differences in mm, not changes in circumference. Yaw is the raw guide estimate in degrees relative to each view. Empty fields indicate unavailable results.

## Phone distance

Run `node scripts/arm-check.mjs http://127.0.0.1:5192 --distance`. Open [/phone-distance.html](/phone-distance.html) to compare the same pose across cameras. This uses the first 12 figures with yaw −10°, 0° and +10°, two views and two arm positions. All 720 images run through the same MediaPipe pose and segmentation model. The unobstructed control for each image is rendered at the same distance and yaw. The error measures extraction of the silhouette, not recovery of body measurements.

Assume a 4:3 sensor in portrait and 13, 24, 48 and 72 mm diagonal full-frame equivalents. The long side of the equivalent sensor is 0.8 × hypot(36, 24) mm. For focal length f and desired projected height fraction p, distance in statures is f divided by the product of that long side and p. The first four trials use p = 0.78 and the final 24 mm trial uses 0.52. The level camera points at mid-height. No lens distortion or phone processing is simulated.

## Clearance and close-camera recovery

For the front pose, leave both arms slightly out. In profile let them hang naturally. The preview and photo fitter look for separate arm segments at least 1.2% of stature wide with gaps of at least 0.3% of stature on both sides. The front image gets a retake prompt when fewer than 80% of the waist rows pass. The override resets when the front shot changes. The arm and distance CSVs include the fraction in `front_clearance`. On 420 front renders with arms, the prompt caught all 196 absolute waist width errors above 25 mm and flagged 4 of the 224 remaining images. A clear mask cannot guarantee a good fit.

Camera correction searches from 0.45 to 4 times stature. Enter the optional camera distance only if both shots were taken from the same spot. It acts as a soft constraint, allowing the front and side fits to vary slightly. The fitted camera range is an estimate. The solver assumes a pinhole camera.

Run `node scripts/close-camera.mjs` and repeat with `--measured`. This paired test uses clean projected outlines of the first 12 figures at three distances, known stature and girths, exact level readings, and opposite view offsets of −10°, 0° or 10°. The distance input alternates a ±5 cm error by figure and is rounded to the nearest 5 cm. The prior baseline uses the fitter from 1261a6a. This isolates perspective recovery from the mask check and excludes lens distortion.

## From input images to the lounge draft

Open [/photo-lounge.html](/photo-lounge.html) to inspect the first 24 mm pair, both segmentation masks, the recovered dress form and the MTOC Diagram 15 draft. Run `node scripts/lounge-example.mjs` with the local model and Vite at port 5192 to regenerate the PNGs and fitting record. The report uses that record and calls the actual lounge draft module in the browser. Switch between the two modes to export the selected draft SVG or a measure sheet for the viewer. The saved examples in `scripts/lounge-example/` use the default display with construction off.

The original figure controls are used to render the inputs and show the comparison. Both fits receive stature, level pitch and roll, approximate range and any accepted MediaPipe hints. Only the tape-assisted fit receives the original chest, waist and seat. MTOC uses the selected girths, recovered nape-to-waist length, chart half back and a 29-inch style length. This is a two-piece body draft. Posture alterations require separate review.

To repeat the larger mask benchmark run `node scripts/mask-samples.mjs` and then `node scripts/mask-recovery.mjs > scripts/mask-recovery.csv`. The cache under photo-fit.local stores byte-quantized masks. Run with `--estimate` on the second command to omit the three girths. Each of 30 figures has two camera distances. The CSV stores signed image girth errors and signed fit errors in mm, yaw in degrees, outline and mean absolute setting error in mm. Across 60 tape-assisted pairs, mean absolute setting error was 7.56 mm. These are synthetic images with simplified heads and arms, uniform lighting and a plain background.

## Live frame selection

Use the live camera panel on a trusted HTTPS origin or localhost. Grant camera and orientation permissions. With automatic selection enabled, the page samples portrait frames approximately four times a second. It uses the same frame for the model and the review image, retaining at most 1536 pixels on the long edge. Inference uses at most 768 pixels. The browser keeps the selected frame locally until you accept or retry it.

Five distinct steady frames must meet the angle, framing, outline contrast and front arm clearance checks. A gap above 750 ms, excessive outline movement or a yaw spread over 5° restarts the sequence. The score favours sharper silhouette edges and smaller deviations from the target. Review each view before fitting. Manual capture remains available if the yaw estimate is unreliable. LAN HTTP offers native still capture only.
