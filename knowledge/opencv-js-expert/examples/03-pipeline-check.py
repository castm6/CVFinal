"""Python-OpenCV prototype of the grading pipeline on synthetic photos. Run: python3 03-pipeline-check.py
It checks the algorithm only. It does NOT test the JavaScript bindings or real photos."""
import cv2, numpy as np

W, H, Q, CH = 850, 1100, 20, 4
MARKS = [(60, 60), (790, 60), (790, 1040), (60, 1040)]      # marker centres: TL TR BR BL
bubble = lambda q, c: (260 + c * 90, 180 + q * 42)

def draw(answers):  # answers[q] = list of (choice, grey level); lower grey = darker mark
    s = np.full((H, W), 255, np.uint8)
    for x, y in MARKS:
        cv2.rectangle(s, (x - 20, y - 20), (x + 20, y + 20), 0, -1)
    cv2.rectangle(s, (110, 45), (230, 75), 0, -1)            # orientation bar next to TL
    for q in range(Q):
        for c in range(CH):
            cv2.circle(s, bubble(q, c), 14, 0, 2)
        for c, grey in answers[q]:
            cv2.circle(s, bubble(q, c), 12, grey, -1)
    return s

def photograph(sheet):  # perspective, uneven light, blur, noise
    src = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    dst = np.float32([[130, 90], [930, 140], [900, 1250], [80, 1180]])
    p = cv2.warpPerspective(sheet, cv2.getPerspectiveTransform(src, dst), (1050, 1350), borderValue=70)
    light = np.linspace(1.0, 0.65, p.shape[1])[None, :]
    noise = np.random.default_rng(1).normal(0, 4, p.shape)
    return cv2.GaussianBlur(np.clip(p * light + noise, 0, 255).astype(np.uint8), (3, 3), 0)

def find_markers(g):
    bw = cv2.adaptiveThreshold(g, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 101, 15)
    contours, _ = cv2.findContours(bw, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    found = []
    for c in contours:
        a = cv2.approxPolyDP(c, 0.03 * cv2.arcLength(c, True), True)
        area = cv2.contourArea(a)
        if len(a) != 4 or not cv2.isContourConvex(a) or area < 600:
            continue
        x, y, w, h = cv2.boundingRect(a)
        solid = cv2.mean(bw[y + h//4: y + 3*h//4, x + w//4: x + 3*w//4])[0] > 230
        if solid and 0.7 < w / h < 1.4 and area / (w * h) > 0.7:
            found.append(a.reshape(4, 2).mean(0))
    assert len(found) >= 4, f"only {len(found)} markers"
    p = np.float32(found); s, d = p.sum(1), p[:, 0] - p[:, 1]
    return np.float32([p[s.argmin()], p[d.argmax()], p[s.argmax()], p[d.argmin()]])

def flatten(g):
    m = cv2.getPerspectiveTransform(find_markers(g), np.float32(MARKS))
    return cv2.warpPerspective(g, m, (W, H), borderValue=255)

def scores(binary):  # share of "ink" pixels inside each bubble, ignoring the printed ring
    mask = np.zeros((21, 21), np.uint8); cv2.circle(mask, (10, 10), 9, 255, -1)
    out = np.zeros((Q, CH))
    for q in range(Q):
        for c in range(CH):
            x, y = bubble(q, c)
            roi = cv2.bitwise_and(binary[y-10:y+11, x-10:x+11], mask)
            out[q, c] = cv2.countNonZero(roi) / cv2.countNonZero(mask)
    return out

def darkness(gray):  # mean darkness inside each bubble compared with the nearby paper (0 white, 1 black)
    paper = cv2.dilate(gray, cv2.getStructuringElement(cv2.MORPH_RECT, (41, 41)))
    paper = cv2.blur(paper, (41, 41)).astype(np.float32)
    ink = np.clip(1 - gray / np.maximum(paper, 1), 0, 1)
    mask = np.zeros((21, 21), np.uint8); cv2.circle(mask, (10, 10), 9, 255, -1)
    return np.array([[cv2.mean(ink[y-10:y+11, x-10:x+11], mask)[0]
                      for x, y in (bubble(q, c) for c in range(CH))] for q in range(Q)])

def classify(row, filled=0.4, faint=0.15):  # starting values, tune on real photos
    hi = [i for i, v in enumerate(row) if v >= filled]
    if any(faint <= v < filled for v in row): return "unclear"
    if not hi: return "blank"
    return "double" if len(hi) > 1 else "ABCD"[hi[0]]

answers = [[(q % 4, 40)] for q in range(Q)]
answers[3] = []                          # blank
answers[7] = [(0, 40), (2, 40)]          # double
expected = ["ABCD"[q % 4] for q in range(Q)]
expected[3], expected[7] = "blank", "double"

flat = flatten(photograph(draw(answers)))
_, otsu = cv2.threshold(flat, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
adaptive = cv2.adaptiveThreshold(flat, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 11, 10)
got = [classify(r) for r in darkness(flat)]
wrong = [(q + 1, expected[q], got[q]) for q in range(Q) if got[q] != expected[q]]
assert not wrong, wrong

marked = np.zeros((Q, CH), bool)
for q in range(Q):
    for c, _ in answers[q]: marked[q, c] = True
d = darkness(flat)
print(f"darkness: lowest filled {d[marked].min():.2f}, highest empty {d[~marked].max():.2f}")

# Why not simply threshold first? Compare two black-and-white versions.
_, otsu = cv2.threshold(flat, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
adaptive = cv2.adaptiveThreshold(flat, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 11, 10)
for name, b in (("otsu", otsu), ("adaptive block 11", adaptive)):
    s = scores(b)
    print(f"{name}: lowest filled {s[marked].min():.2f}, highest empty {s[~marked].max():.2f}")

# Probe lighter pencil-like marks.
for grey in (80, 120, 160, 190, 215):
    a = [[(0, grey)]] + answers[1:]
    f = flatten(photograph(draw(a)))
    _, b = cv2.threshold(f, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    print(f"grey {grey}: darkness -> {classify(darkness(f)[0])} ({darkness(f)[0][0]:.2f}), otsu score {scores(b)[0][0]:.2f}")
print(f"PASS cv2 {cv2.__version__}, {Q}/{Q} on one synthetic photo (dark marks)")
