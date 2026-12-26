export const saveFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
export const savePdf = (bytes: ArrayBuffer, title: string) => saveFile(new Blob([bytes], { type: "application/pdf" }), `${title.replace(/[^\w.\- ]/g, "_")}.pdf`);
