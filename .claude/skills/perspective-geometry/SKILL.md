---
name: perspective-geometry
description: "Order corners, map coordinates between image sizes, choose output size, and warp. Use when handling corners, scaling, or warping."
---

# perspective-geometry

Order corners, map coordinates between image sizes, choose output size, and warp.

## How
- Order corners TL, TR, BR, BL and reject results where any two are the same point.
- Convert between coordinate spaces with explicit scale factors.
- Output width is the longer of the top and bottom edges; height is the longer of the left and right edges; round to whole pixels and cap the size.
- Pass points to OpenCV as four x,y pairs in matching order.

## Done when
Tests cover a rotated quad, shuffled input points, and a round trip between coordinate spaces.
