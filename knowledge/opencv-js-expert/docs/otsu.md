# Otsu thresholding

Source: <https://docs.opencv.org/4.x/d7/d4d/tutorial_py_thresholding.html> (Python tutorial, not an OpenCV.js page)

Notes are paraphrased from the source (read 2026-11-28 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Otsu chooses one global threshold from the image histogram, ignoring the threshold you pass in.
- It is designed for histograms with two peaks; noise hurts it, so the tutorial blurs first.
- Being global, it does not handle uneven lighting.

## For this project
- Observed in `examples/03-pipeline-check.py` (computer-drawn sheets): marks at grey 160 and 190 scored 0.00 after Otsu, so they would be called blank.
