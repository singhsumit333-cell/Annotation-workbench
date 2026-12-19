# Projection Mapper

A browser-based projection-mapping app. Map animated effects, videos, images or a live camera onto
real objects of any shape (rectangle, circle, triangle, hexagon, star, zigzag, arch, heart, or any
shape you draw), with corner-pin warping to correct perspective and keystone.

**Works with any projector.** To your computer, a projector is just another screen, so no
projector-specific driver or model is needed. Just pick the projector's **native resolution** in the app.

## Ways to connect the projector

| Connection | How |
|---|---|
| **HDMI cable** (most reliable) | Set the projector as an *extended* display. Click **Open output window**, drag it onto the projector and press **F** for fullscreen. If the window opens on the wrong screen, drag it. In Chrome/Edge it opens on the second screen automatically. |
| **Wi-Fi, same network** (projector, Android TV stick, Fire TV, phone or PC with a browser) | Run the local server (below) and open the printed `http://<laptop-ip>:8080/?output` link on the projector's browser. It renders the mapping itself and updates live while you edit on the laptop. Videos and images you load are sent to it automatically. |
| **Wi-Fi screen mirroring** (Miracast / "Screen Mirror", Chromecast, AirPlay) | Mirror or extend your laptop to the projector (Windows: <kbd>Win</kbd>+<kbd>K</kbd>), then use **Open output window** or **Fullscreen output in this window**. |
| Bluetooth | Not supported: Bluetooth is too slow for video. Use Wi-Fi or HDMI. |

## Running it

*Without Wi-Fi output:* just open `index.html` in Chrome or Edge.

*With Wi-Fi output (recommended):* install [Node.js](https://nodejs.org) (LTS), then
- Windows: double-click `start-windows.bat`
- macOS / Linux: run `./start-mac-linux.sh` (or `node server.js`)

The editor opens at `http://localhost:8080/`. The terminal shows the link for the projector, which is also
shown in the editor's **Wi-Fi output** box. Both devices must be on the same Wi-Fi. If Windows
asks whether to allow Node.js on private networks, click **Allow**. Use `PORT=9000 node server.js`
for another port.

## Mapping workflow

1. Choose the projector resolution. Budget mini/LED projectors are often 800×480 or 1280×720 native even when they accept 1080p.
2. Add a surface. Turn on **Show outlines on projector** (<kbd>G</kbd>).
3. **Warp corners** mode: drag the 4 pink corners until the projected outline sits on the real object.
4. **Edit shape points** mode: drag the cyan points, double-click an edge to add a point, right-click a point to delete it.
5. Pick content: 17 animated effects (plasma, fire, water, kaleidoscope, neon outline that follows the shape, facade bricks…), a video, an image or a camera. Adjust colours, speed, scale, rotation, hue, brightness, opacity and soft edges.
   *Span whole output* runs one video across several surfaces (e.g. the faces of a box).
6. Turn outlines off. Projects autosave in the browser. **Save file / Open file** stores the project as JSON.

Keys: arrows nudge 1px (Shift = 10px) · Tab next surface · Del delete · Ctrl+D duplicate ·
Ctrl+Z / Ctrl+Y undo/redo · G outlines · T test pattern · B blackout · F fullscreen · Esc cancel drawing.

Tip: video files must be re-selected after a browser reload unless you run the Wi-Fi server, which keeps uploaded media in `media/`.
