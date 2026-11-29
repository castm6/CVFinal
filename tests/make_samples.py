"""Draws computer-generated test sheets with known answers. Run: python3 tests/make_samples.py
Geometry is copied from docs/00-use-case.md on purpose (not from layout.js) so drift is caught.
These are NOT photos of real paper."""
import json, pathlib, cv2, numpy as np

OUT = pathlib.Path(__file__).parent / 'samples'
OUT.mkdir(exist_ok=True)
W, H = 850, 1100
MARKS = [(60, 60), (790, 60), (790, 1040), (60, 1040)]

def draw(answers, hide_marker=None, bar=True):
    s = np.full((H, W), 255, np.uint8)
    for i, (x, y) in enumerate(MARKS):
        if i != hide_marker:
            cv2.rectangle(s, (x - 20, y - 20), (x + 19, y + 19), 0, -1)
    if bar:
        cv2.rectangle(s, (110, 45), (229, 74), 0, -1)
    for c, letter in enumerate('ABCD'):
        cv2.putText(s, letter, (252 + 90 * c, 154), cv2.FONT_HERSHEY_SIMPLEX, 0.6, 0, 2, cv2.LINE_AA)
    for q in range(20):
        cv2.putText(s, str(q + 1), (190, 187 + 42 * q), cv2.FONT_HERSHEY_SIMPLEX, 0.55, 0, 1, cv2.LINE_AA)
        for c in range(4):
            cv2.circle(s, (260 + 90 * c, 180 + 42 * q), 14, 0, 2, cv2.LINE_AA)
        for letter, grey in answers[q]:
            cv2.circle(s, (260 + 90 * 'ABCD'.index(letter), 180 + 42 * q), 12, grey, -1, cv2.LINE_AA)
    return s

def photo(sheet, quad, size, shade=0.65, noise=4, seed=1):
    src = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    p = cv2.warpPerspective(sheet, cv2.getPerspectiveTransform(src, np.float32(quad)), size, borderValue=75)
    light = np.linspace(1.0, shade, p.shape[1])[None, :]
    p = np.clip(p * light + np.random.default_rng(seed).normal(0, noise, p.shape), 0, 255).astype(np.uint8)
    return cv2.GaussianBlur(p, (3, 3), 0)

UPRIGHT, SIZE = [[130, 90], [930, 140], [900, 1250], [80, 1180]], (1050, 1350)

def sheet_answers(offset=0, special=()):
    answers = [[('ABCD'[(q + offset) % 4], 40)] for q in range(20)]
    expected = ['ABCD'[(q + offset) % 4] for q in range(20)]
    for q, marks, label in special:
        answers[q], expected[q] = marks, label
    return answers, expected

def main():
    cases = {}
    def add(name, img, **info):
        cv2.imwrite(str(OUT / f'{name}.jpg'), img, [cv2.IMWRITE_JPEG_QUALITY, 90])
        cases[name] = info

    a, e = sheet_answers()
    add('01-clean-dark', photo(draw(a), UPRIGHT, SIZE), expected=e)
    a, e = sheet_answers(1, [(3, [], 'blank'), (7, [('A', 40), ('C', 40)], 'double'), (11, [('B', 190)], 'unclear')])
    add('02-blank-double-unclear', photo(draw(a), UPRIGHT, SIZE), expected=e)
    a, e = sheet_answers(2)
    flat = photo(draw(a), UPRIGHT, SIZE)
    add('03-rotated-90', cv2.rotate(flat, cv2.ROTATE_90_CLOCKWISE), expected=e, rotation=90)
    add('04-rotated-180', cv2.rotate(flat, cv2.ROTATE_180), expected=e, rotation=180)
    add('05-rotated-270', cv2.rotate(flat, cv2.ROTATE_90_COUNTERCLOCKWISE), expected=e, rotation=270)
    m = cv2.getRotationMatrix2D((525, 675), 20, 0.78)
    add('06-tilted-20deg', cv2.warpAffine(flat, m, SIZE, borderValue=75), expected=e)
    a, e = sheet_answers(3)
    add('07-steep-angle-shadow', photo(draw(a), [[260, 150], [820, 190], [990, 1230], [60, 1190]], SIZE, shade=0.45, noise=7), expected=e)
    a, e = sheet_answers(0, [(q, [('ABCD'[q % 4], 105)], 'ABCD'[q % 4]) for q in range(0, 20, 2)])
    add('08-medium-grey-marks', photo(draw(a), UPRIGHT, SIZE), expected=e)
    a, e = sheet_answers()
    add('09-missing-marker', photo(draw(a, hide_marker=2), UPRIGHT, SIZE), reject='markers_not_found')
    add('10-no-orientation-bar', photo(draw(a, bar=False), UPRIGHT, SIZE), reject='orientation_failed')
    add('11-mirrored', cv2.flip(photo(draw(a), UPRIGHT, SIZE), 1), reject='orientation_failed')
    junk = np.random.default_rng(5).integers(0, 256, (900, 700), np.uint8)
    add('12-junk-noise', junk, reject='markers_not_found')
    add('13-blank-page', np.full((900, 700), 230, np.uint8), reject='markers_not_found')
    (OUT / 'expected.json').write_text(json.dumps(cases, indent=1))
    print(len(cases), 'samples written')

if __name__ == '__main__':
    main()
