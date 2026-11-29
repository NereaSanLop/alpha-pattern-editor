# Alpha Pattern Editor

Design alpha friendship bracelet patterns in your browser. Export a knot diagram as PNG, or save an editable pattern as TXT and reopen it later with the original colors.

## Draw a pattern

Open [`index.html`](index.html) in a browser. The editor runs locally with plain HTML, CSS, and JavaScript, so there are no dependencies to install. The interface is in Spanish.

1. Enter the number of stitches across (`Ancho`, 1–100) and the number of rows (`Alto`, 1–200), then click **Ajustar cuadrícula**.
2. Pick a swatch, use the visual color picker, or enter a six-digit code such as `#cf4381` in **Color HEX**. To reuse a color already on the grid, select **Cuentagotas** and click a stitch. The editor returns to your previous painting tool.
3. Choose a **1×1**, **2×2**, or **3×3** brush, then click or drag to paint. Select **Cubo** to fill a region of the same color connected through shared edges. Hover to preview which stitches will change.
4. Use **Deshacer** to undo the last stroke, fill, resize, or import.

## Save and reopen a pattern

1. Click **Generar patrón** to see the numbered knot diagram and the text pattern. The knot directions alternate by row.
2. Enter an optional title in **Título para la descarga** to name the downloaded files. Click **Descargar TXT** to save the editable pattern with its HEX color legend or **Descargar PNG** to save the knot diagram as an image. Use **Copiar con colores** to copy the TXT contents.
3. To continue editing later, open the TXT file, copy its full contents, and paste them into **Importar patrón**. Click **Importar al lienzo** to rebuild the grid with the saved dimensions and colors.

Save your pattern before refreshing or closing the page. The editor keeps the current grid in memory.

## Text pattern format

Each line represents one row of stitches, written from left to right. Colors are assigned symbols in order of first appearance, scanning from the top-left. The first color uses `-`, the second uses `b`, the third uses `c`, and so on. The on-screen legend shows the color for each symbol.

```text
-------
--bbb--
-b---b-
--ccc--
-------

- #ffffff
b #cf4381
c #6550c7
```

Separate the grid from the legend with a blank line. Every grid row must have the same number of stitches. Each legend entry contains one symbol and its HEX color. Use **Copiar sin colores** to copy just the grid. When importing a grid by itself, the editor assigns colors automatically.
