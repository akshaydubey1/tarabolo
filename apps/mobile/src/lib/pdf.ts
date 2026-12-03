// Native PDF: print the report HTML to a file with the system renderer, then open the share sheet.
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { KundliReport, reportHtml } from './report';

export type SaveOutcome = 'saved' | 'declined' | 'unavailable';

export async function exportReport(r: KundliReport): Promise<{ previews: string[]; save: () => Promise<SaveOutcome> }> {
  const html = reportHtml(r);
  return {
    previews: [],
    save: async () => {
      try {
        const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: r.filename });
          return 'saved';
        }
        await Print.printAsync({ uri });
        return 'saved';
      } catch {
        return 'unavailable';
      }
    },
  };
}
