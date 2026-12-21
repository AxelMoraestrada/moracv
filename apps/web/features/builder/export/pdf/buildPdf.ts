import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { Block, HARVARD_TOKENS as T, ResumeData, buildCvBlocks, cvFileName } from '@moracv/shared';

/**
 * Definición del PDF (pdfmake). Texto vectorial seleccionable: NUNCA imágenes.
 * Mismas medidas que el DOCX (twips -> puntos) y mismos bloques que la vista previa.
 * Fuente: Carlito (métricas idénticas a Calibri, licencia libre) incrustada en el PDF.
 */
const ptOf = (tw: number) => tw / 20;
const hp = (v: number) => v / 2;

export const PDF_FONT = T.font.pdfEmbedFamily;
const PAGE_W_PT = T.page.widthTw / 20;
const MARGIN_L = ptOf(T.page.marginLeftTw);
const MARGIN_R = ptOf(T.page.marginRightTw);
const CONTENT_W = PAGE_W_PT - MARGIN_L - MARGIN_R;

const runs = (b: Extract<Block, { runs: unknown }>) => b.runs.map((r) => ({ text: r.text, bold: !!r.bold }));

/** Espacio posterior del bloque (twips): Word/LibreOffice/CSS usan max(después, antes), no la suma. */
const afterOf = (b: Block | undefined): number => {
  if (!b) return 0;
  switch (b.type) {
    case 'name': return T.spacing.name.after;
    case 'subtitle': return T.spacing.subtitle.after;
    case 'contact': return T.spacing.contact.after;
    case 'heading': return T.spacing.sectionHeading.after;
    default: return b.afterTw;
  }
};

function toContent(b: Block, prev?: Block): Content {
  switch (b.type) {
    case 'name':
      return { text: b.text, alignment: 'center', bold: true, fontSize: hp(T.sizeHp.name), margin: [0, 0, 0, ptOf(T.spacing.name.after)] };
    case 'subtitle':
      return { text: b.text, alignment: 'center', margin: [0, 0, 0, ptOf(T.spacing.subtitle.after)] };
    case 'contact':
      return { text: b.text, alignment: 'center', fontSize: hp(T.sizeHp.contact), color: `#${T.color.contact}`, margin: [0, 0, 0, ptOf(T.spacing.contact.after)] };
    case 'heading':
      return {
        margin: [0, ptOf(Math.max(0, T.spacing.sectionHeading.before - afterOf(prev))), 0, 0],
        stack: [
          { text: b.text, bold: true, fontSize: hp(T.sizeHp.heading) },
          {
            canvas: [{ type: 'line', x1: 0, y1: 0, x2: CONTENT_W, y2: 0, lineWidth: T.headingBorder.sizeEighthPt / 8, lineColor: `#${T.headingBorder.color}` }],
            margin: [0, T.headingBorder.spacePt, 0, ptOf(T.spacing.sectionHeading.after)],
          },
        ],
      };
    case 'paragraph':
      return { text: runs(b), margin: [0, 0, 0, ptOf(b.afterTw)] };
    case 'bullet': {
      // Viñeta como texto real ("•") en su propia columna: sangría izq. 360 y colgante 215 twips, como en el DOCX.
      const gap = ptOf(T.bullet.leftTw - T.bullet.hangingTw);
      return {
        columns: [
          { width: gap, text: '' },
          { width: ptOf(T.bullet.hangingTw), text: T.bullet.char },
          { width: '*', text: runs(b) },
        ],
        columnGap: 0,
        margin: [0, 0, 0, ptOf(b.afterTw)],
      };
    }
  }
}

/** Cada título viaja pegado al bloque que le sigue (unbreakable): nunca queda huérfano al final de una página. */
function toContentList(blocks: Block[]): Content[] {
  const out: Content[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type === 'heading' && i + 1 < blocks.length) {
      out.push({ unbreakable: true, stack: [toContent(b, blocks[i - 1]), toContent(blocks[i + 1], b)] });
      i++;
    } else {
      out.push(toContent(b, blocks[i - 1]));
    }
  }
  return out;
}

export function buildPdfDefinition(data: ResumeData): TDocumentDefinitions {
  return {
    pageSize: 'A4',
    pageMargins: [MARGIN_L, ptOf(T.page.marginTopTw), MARGIN_R, ptOf(T.page.marginBottomTw)],
    info: { title: data.header.fullName ? `CV ${data.header.fullName}` : 'CV', author: data.header.fullName || 'MoraCV', creator: 'MoraCV' },
    defaultStyle: { font: PDF_FONT, fontSize: hp(T.sizeHp.body), lineHeight: 1.0, color: `#${T.color.text}` },
    content: toContentList(buildCvBlocks(data)),
  };
}

export const pdfFileName = (d: ResumeData) => cvFileName(d, 'pdf');

/** Mapa de fuentes para pdfmake (los archivos viven en el vfs o en disco, según el entorno). */
export const PDF_FONT_FILES = {
  [PDF_FONT]: { normal: 'Carlito-Regular.woff', bold: 'Carlito-Bold.woff', italics: 'Carlito-Regular.woff', bolditalics: 'Carlito-Bold.woff' },
};
