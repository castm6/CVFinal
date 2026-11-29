// Shared sheet layout, in sheet units (850 x 1100). The printable sheet and the grader both read it.
(function (root) {
  const markers = [{ x: 60, y: 60 }, { x: 790, y: 60 }, { x: 790, y: 1040 }, { x: 60, y: 1040 }]; // TL TR BR BL
  const SheetLayout = {
    width: 850, height: 1100,
    markerSize: 40, markers,
    orientationBar: { x: 110, y: 45, width: 120, height: 30 },
    questions: 20, choices: ['A', 'B', 'C', 'D'],
    bubbleRadius: 14, sampleRadius: 9,
    bubble: (q, c) => ({ x: 260 + 90 * c, y: 180 + 42 * q }),
    questionLabel: (q) => ({ x: 225, y: 180 + 42 * q }),
    choiceLabel: (c) => ({ x: 260 + 90 * c, y: 148 }),
    labelFontSize: 18,
  };
  for (const m of markers) Object.freeze(m);
  Object.freeze(markers);
  root.SheetLayout = Object.freeze(SheetLayout);
  if (typeof module !== 'undefined') module.exports = SheetLayout;
})(typeof self !== 'undefined' ? self : globalThis);
