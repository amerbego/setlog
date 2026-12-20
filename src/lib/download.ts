/**
 * Bestand bewaren. Op iOS via de deelknop (zodat het in iCloud Drive kan),
 * anders een gewone download. Geeft false als de gebruiker annuleert.
 */
export async function saveFile(content: string, fileName: string, mime: string, title: string): Promise<boolean> {
  const file = new File([content], fileName, { type: mime });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return true;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false;
      // Delen mislukt: val terug op downloaden.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
