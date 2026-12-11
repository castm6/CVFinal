// Webcam capture. The track is stopped on capture, cancel, leaving the view, and page hide.
import { $, say } from './dom.js';

export function setupCamera(onCapture) {
  let stream = null, request = 0, many = false, taken = 0;
  const stop = () => {
    request++; // a permission answer that arrives later is ignored and released
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    $('video').srcObject = null;
    $('camera').hidden = true;
    $('snap').disabled = true;
    many = false; taken = 0;
    $('cameraDone').hidden = true;
    $('cameraCount').textContent = '';
  };
  // One photo (the camera closes after it) or several (it stays open, each photo joins the batch, Done closes it).
  async function start(multi) {
    stop();
    many = multi;
    $('cameraDone').hidden = !multi;
    say('inputMessage', '');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return say('inputMessage', 'The camera is not available here. You can upload a photo instead.');
    const mine = ++request;
    $('camera').hidden = false;
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } } });
      if (mine !== request) return got.getTracks().forEach((t) => t.stop());
      stream = got;
      $('video').srcObject = got;
      await $('video').play();
      $('snap').disabled = false;
    } catch (err) {
      if (mine !== request) return;
      stop();
      const text = { NotAllowedError: 'Camera access is off.', NotFoundError: 'No camera was found.', NotReadableError: 'The camera is being used by another app.' }[err.name] || 'The camera could not start.';
      say('inputMessage', `${text} You can upload a photo instead.`);
    }
  }
  $('cameraButton').addEventListener('click', () => start(false));
  $('cameraManyButton').addEventListener('click', () => start(true));
  $('snap').addEventListener('click', () => {
    const video = $('video');
    if (!video.videoWidth) return;
    const frame = document.createElement('canvas');
    frame.width = video.videoWidth;
    frame.height = video.videoHeight;
    frame.getContext('2d').drawImage(video, 0, 0);
    if (many) {
      taken++;
      $('cameraCount').textContent = `${taken} photo${taken === 1 ? '' : 's'} taken`;
      onCapture(frame, true);
      return;
    }
    stop();
    onCapture(frame, false);
  });
  $('cameraDone').addEventListener('click', stop);
  $('cameraCancel').addEventListener('click', stop);
  addEventListener('pagehide', stop);
  return stop;
}
