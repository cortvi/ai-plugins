// TEMPORARY (test-effect: runtime): the browser side of files and the clipboard.

type PickedFile = {
  name: string
  text: string
};

/**
 * Downloads data as a JSON file.
 * @param fileName The name the browser saves it under.
 * @param data What to write.
 */
export const downloadJson = (fileName: string, data: unknown) =>
{
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

/**
 * Asks for JSON files and reads them.
 * @returns The picked files, none when the dialog is cancelled.
 */
export const pickJsonFiles = (): Promise<PickedFile[]> => new Promise((resolve) =>
{
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.multiple = true;
  input.hidden = true;

  // Detached inputs don't open the dialog in every browser:
  document.body.append(input);
  input.addEventListener('cancel', () =>
  {
    input.remove();
    resolve([]);
  });
  input.addEventListener('change', async () =>
  {
    const files = Array.from(input.files ?? []);
    input.remove();
    resolve(await Promise.all(files.map(async (file) => ({ name: file.name, text: await file.text() }))));
  });
  input.click();
});

/**
 * Copies text to the clipboard.
 * @param text The text to copy.
 */
export const copyText = async (text: string) =>
{
  try
  {
    await navigator.clipboard.writeText(text);
  }
  catch (error)
  {
    console.warn('test-effect: could not copy to the clipboard.', error);
  }
};
