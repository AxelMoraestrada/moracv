import {
  AlignmentType, BorderStyle, Document, LevelFormat, Paragraph, TextRun,
} from 'docx';
import { Block, HARVARD_TOKENS as T, ResumeData, buildCvBlocks } from '@moracv/shared';

/**
 * Exportador DOCX (corre en el navegador). Dibuja los mismos bloques que la vista previa,
 * con las medidas EXACTAS de la plantilla (HARVARD_TOKENS, en twips y half-points).
 * Reglas ATS: solo párrafos; nada de tablas, imágenes, cuadros de texto, encabezados ni pies.
 */
const FONT = T.font.family;
const BULLET_REF = 'moracv-bullets';

const run = (text: string, o: { bold?: boolean; size?: number; color?: string } = {}) =>
  new TextRun({ text, bold: o.bold, size: o.size ?? T.sizeHp.body, color: o.color, font: FONT });

function toParagraph(b: Block): Paragraph {
  switch (b.type) {
    case 'name':
      return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: T.spacing.name.after }, children: [run(b.text, { bold: true, size: T.sizeHp.name })] });
    case 'subtitle':
      return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: T.spacing.subtitle.after }, children: [run(b.text)] });
    case 'contact':
      return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: T.spacing.contact.after }, children: [run(b.text, { size: T.sizeHp.contact, color: T.color.contact })] });
    case 'heading':
      return new Paragraph({
        keepNext: true,
        spacing: { before: T.spacing.sectionHeading.before, after: T.spacing.sectionHeading.after },
        border: { bottom: { style: BorderStyle.SINGLE, size: T.headingBorder.sizeEighthPt, space: T.headingBorder.spacePt, color: T.headingBorder.color } },
        children: [run(b.text, { bold: true, size: T.sizeHp.heading })],
      });
    case 'paragraph':
      return new Paragraph({ spacing: { after: b.afterTw }, children: b.runs.map((r) => run(r.text, { bold: r.bold })) });
    case 'bullet':
      return new Paragraph({
        numbering: { reference: BULLET_REF, level: 0 },
        spacing: { after: b.afterTw },
        children: b.runs.map((r) => run(r.text, { bold: r.bold })),
      });
  }
}

export function buildDocxDocument(data: ResumeData): Document {
  const blocks = buildCvBlocks(data);
  return new Document({
    creator: 'MoraCV',
    title: data.header.fullName ? `CV ${data.header.fullName}` : 'CV',
    styles: {
      default: {
        document: { run: { font: FONT, size: T.sizeHp.body, language: { value: T.lang } } },
      },
    },
    numbering: {
      config: [
        {
          reference: BULLET_REF,
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: T.bullet.char,
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: T.bullet.leftTw, hanging: T.bullet.hangingTw } }, run: { font: FONT } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: T.page.widthTw, height: T.page.heightTw },
            margin: { top: T.page.marginTopTw, bottom: T.page.marginBottomTw, left: T.page.marginLeftTw, right: T.page.marginRightTw, header: 0, footer: 0 },
          },
        },
        children: blocks.map(toParagraph),
      },
    ],
  });
}
