"""Python-OpenCV mirror of 02-scan-pipeline.js on a synthetic photo. Run: python3 03-pipeline-check.py
This checks the algorithm and parameters. It does NOT test the JavaScript bindings."""
import cv2, numpy as np

truth = np.array([[120, 80], [520, 110], [490, 700], [90, 660]], np.float32)  # TL TR BR BL
photo = np.full((800, 640, 3), 40, np.uint8)
cv2.fillConvexPoly(photo, truth.astype(np.int32), (225, 225, 225))
for y in range(180, 600, 45):
    cv2.line(photo, (180, y), (420, y + 15), (30, 30, 30), 5)

gray = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY)
edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 75, 200)
contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
quads = []
for c in contours:
    a = cv2.approxPolyDP(c, 0.02 * cv2.arcLength(c, True), True)
    if len(a) == 4 and cv2.isContourConvex(a) and cv2.contourArea(a) > 0.2 * gray.size:
        quads.append(a.reshape(4, 2).astype(np.float32))
assert quads, "page not found"
q = max(quads, key=cv2.contourArea)
s, d = q.sum(1), q[:, 0] - q[:, 1]
found = np.array([q[s.argmin()], q[d.argmax()], q[s.argmax()], q[d.argmin()]])
error = np.abs(found - truth).max()
assert error <= 6, error
w, h = 400, 590
m = cv2.getPerspectiveTransform(found, np.array([[0, 0], [w-1, 0], [w-1, h-1], [0, h-1]], np.float32))
flat = cv2.warpPerspective(gray, m, (w, h), borderMode=cv2.BORDER_REPLICATE)
bw = cv2.adaptiveThreshold(flat, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 21, 10)
assert set(np.unique(bw)) == {0, 255}
print(f"PASS cv2 {cv2.__version__}, max corner error {error:.1f}px")
