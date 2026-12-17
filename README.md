# Atlasloom
 
[Visit Atlasloom](https://atlasloom.pages.dev/) · This source snapshot predates later changes to the hosted studio.

Atlasloom creates custom street map posters, phone and desktop wallpapers, and short motion videos. It uses a TypeScript editor and a Canvas 2D renderer. The SVG exporter writes paths and text directly, with embedded fonts.

## Run the ready-to-host version

Serve the included dist directory with any static web server. With Python installed, run the following in the project directory.

```sh
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080 in a modern browser. Static web hosting also works. Use HTTPS for location access, clipboard and native sharing. Opening index.html directly from a file manager can block module and vector data requests.

## Edit and build

Use Node 22 or newer. Install the pinned dependencies, rebuild the scripts and fonts, and check the city data and geometry.

```sh
npm ci
npm run build
node check.mjs
```

Keep dist/index.html, dist/style.css, dist/mark.svg and dist/maps intact. They are source assets. The build writes its output alongside them. To deploy independently, serve only the contents of dist. No database, paid API key or server process is required for this version.

## Editor

- Search by place name or enter latitude, longitude. Drag or pinch the poster, or use the zoom and rotation controls. Recenter restores your last search.
- Choose a preset or edit any of seven colors. Use Layout for borders, templates and aspect ratios. Select Text to edit wording and typeface. Toggle map features in Layers. Some features appear only at detailed zoom levels.
- In Markers, select a symbol and choose Place on map. Drag to reposition. For photo markers, select a local JPG, PNG or WebP. Finish editing before choosing another symbol. Connected distances are direct geodesic estimates, not walking or driving directions.
- Motion previews the camera movement. Add local audio for video export. Keep the tab active throughout recording. Output uses MP4 or WebM depending on browser support. Video is limited to 1920 pixels on the long edge. Still exports reach 4096 pixels. PDFs contain one rendered raster image. SVG preserves vector paths and embeds photo markers as images.
- My designs keeps saved copies in this browser. Download a JSON project for backup or transfer. The current draft auto-saves locally. A shared design URL includes the map coordinates and text after the hash. Access to a private deployment is still required. Share photo designs as images or project files. Audio is never embedded in the project.
- For mobile, tap the active tool to collapse its panel. Drag the handle to resize the panel. On desktop use Ctrl or Command + Z for Undo, add Shift for Redo, and Escape to exit preview.

## Data and dependencies

The seven featured map centers use bundled OpenFreeMap vector tiles. Other locations and zoom levels use https://tiles.openfreemap.org/planet. Submitted place searches use https://nominatim.openstreetmap.org/ with a minimum interval between requests per client. Network availability and service policies apply. Before opening this to high traffic, use a geocoder with suitable capacity and enforce shared rate limits. Location access uses the browser location permission.

Map data © OpenStreetMap contributors, available under ODbL at https://www.openstreetmap.org/copyright . Tiles provided by https://openfreemap.org/ with the OpenMapTiles schema https://openmaptiles.org/ . Keep attribution on exported maps. Font license files are included under dist/fonts. JavaScript notices are in dist next to their corresponding bundles. See package.json for the dependency list.
