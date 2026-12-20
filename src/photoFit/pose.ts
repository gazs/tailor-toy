export async function loadPose(segment = true) {
  const url = '/photo-fit.local/package/vision_bundle.mjs';
  const { FilesetResolver, PoseLandmarker } = await import(/* @vite-ignore */ url);
  return PoseLandmarker.createFromOptions(
    await FilesetResolver.forVisionTasks('/photo-fit.local/package/wasm'),
    {
      baseOptions: { modelAssetPath: '/photo-fit.local/pose.task' },
      runningMode: 'IMAGE',
      outputSegmentationMasks: segment,
    },
  );
}
