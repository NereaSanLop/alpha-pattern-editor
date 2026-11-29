# Alpha Pattern Editor

Design alpha friendship bracelet patterns one stitch at a time. The editor turns your design into a knot diagram and a copyable text pattern.

## Get started

Open [`index.html`](index.html) in a browser. The editor runs locally with plain HTML, CSS, and JavaScript, so there are no dependencies to install. The interface is in Spanish.

1. Enter the number of stitches across (`Ancho`, 1–100) and the number of rows (`Alto`, 1–200), then click **Ajustar cuadrícula**.
2. Pick a preset or custom color. Choose a **1×1**, **2×2**, or **3×3** brush, then click or drag to paint. Hover over the grid to preview the affected stitches.
3. Select **Cubo** to fill a connected area of the same color. Stitches connect through shared edges. Use **Deshacer** to undo the last stroke, fill, or resize.
4. Click **Generar patrón** to see the numbered knot diagram. The arrows alternate direction by row. Use **Descargar PNG** to save the diagram or **Copiar texto** to copy the text pattern.

Export the pattern before closing or refreshing the page. The editable grid is held in memory.

## Text pattern format

Each line represents one row of stitches, written from left to right. Colors are assigned symbols in order of first appearance, scanning from the top-left. The first color uses `-`, the second uses `b`, the third uses `c`, and so on. The on-screen legend shows the color for each symbol.

```text
-------
--bbb--
-b---b-
--ccc--
-------
```