import { LIP_LANDMARKS } from './constants.js';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export function drawDebug(ctx, { faceResult, handResult }, width, height) {
  ctx.clearRect(0, 0, width, height);

  // Draw lip landmarks
  if (faceResult?.faceLandmarks?.[0]) {
    const lm = faceResult.faceLandmarks[0];
    ctx.fillStyle = '#ff4d6d';
    for (const i of LIP_LANDMARKS) {
      const p = lm[i];
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw hand skeletons
  if (handResult?.landmarks?.length) {
    handResult.landmarks.forEach((hand, idx) => {
      const label = handResult.handedness?.[idx]?.[0]?.categoryName ?? 'Hand';
      const color = label === 'Left' ? '#3dd68c' : '#4dabff';

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (const [a, b] of HAND_CONNECTIONS) {
        ctx.beginPath();
        ctx.moveTo(hand[a].x * width, hand[a].y * height);
        ctx.lineTo(hand[b].x * width, hand[b].y * height);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      for (const p of hand) {
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
}
