export const printHtml = async (
  html,
  { orientation = "portrait", pageMargin = "10mm", printWindow: providedWindow } = {},
) => {
  const printWindow = providedWindow || window.open("", "_blank");
  if (!printWindow) {
    throw new Error("The print window was blocked. Allow pop-ups and try again.");
  }

  const pageStyle = `<style>@page { size: A4 ${orientation}; margin: ${pageMargin}; }</style>`;
  const documentHtml = html.replace(/<\/head>/i, `${pageStyle}</head>`);

  try {
    printWindow.document.open();
    printWindow.document.write(documentHtml);
    printWindow.document.close();

    if (printWindow.document.readyState !== "complete") {
      await new Promise((resolve) => printWindow.addEventListener("load", resolve, { once: true }));
    }

    await printWindow.document.fonts?.ready;
    await Promise.all(
      Array.from(printWindow.document.images).map((image) => {
        if (image.complete) {
          return image.naturalWidth
            ? Promise.resolve()
            : Promise.reject(new Error("A report image could not be loaded."));
        }

        return new Promise((resolve, reject) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener(
            "error",
            () => reject(new Error("A report image could not be loaded.")),
            { once: true },
          );
        });
      }),
    );

    printWindow.addEventListener("afterprint", () => printWindow.close(), { once: true });
    printWindow.focus();
    printWindow.print();
  } catch (error) {
    printWindow.close();
    throw error;
  }
};
