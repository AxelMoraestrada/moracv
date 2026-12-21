import '@fontsource/carlito/400.css';
import '@fontsource/carlito/700.css';
import { Block, HARVARD_TOKENS as T, ResumeData, buildCvBlocks } from '@moracv/shared';

/**
 * Hoja Harvard A4 en HTML (landing y vista previa del builder).
 * Se dibuja desde los MISMOS bloques que usan el DOCX y el PDF (`buildCvBlocks`).
 * Todo se mide en "cqw" (1% del ancho de la hoja), de modo que escala igual que el documento real.
 */
const MM_PT = 0.352778;
const A4_W_MM = 210;
const A4_H_MM = 297;
const pt = (v: number) => `${((v * MM_PT) / A4_W_MM) * 100}cqw`;
const tw = (v: number) => pt(v / 20);
const hp = (v: number) => pt(v / 2);
export const A4_PAGE_HEIGHT_CQW = (A4_H_MM / A4_W_MM) * 100;
const GRAY = '#9AA3B2';

const flow = (afterTw: number): React.CSSProperties => ({ margin: 0, marginBottom: tw(afterTw) });

function renderBlock(b: Block, i: number) {
  switch (b.type) {
    case 'name':
      return <p key={i} style={{ ...flow(T.spacing.name.after), textAlign: 'center', fontWeight: 700, fontSize: hp(T.sizeHp.name), color: b.placeholder ? GRAY : undefined }}>{b.text}</p>;
    case 'subtitle':
      return <p key={i} style={{ ...flow(T.spacing.subtitle.after), textAlign: 'center', color: b.placeholder ? GRAY : undefined }}>{b.text}</p>;
    case 'contact':
      return <p key={i} style={{ ...flow(T.spacing.contact.after), textAlign: 'center', fontSize: hp(T.sizeHp.contact), color: b.placeholder ? GRAY : `#${T.color.contact}` }}>{b.text}</p>;
    case 'heading':
      return (
        <p
          key={i}
          style={{
            fontWeight: 700,
            fontSize: hp(T.sizeHp.heading),
            borderBottom: `${(T.headingBorder.sizeEighthPt / 8) * MM_PT}mm solid #000`,
            paddingBottom: tw(T.headingBorder.spacePt * 20),
            marginTop: tw(T.spacing.sectionHeading.before),
            marginBottom: tw(T.spacing.sectionHeading.after),
            breakAfter: 'avoid',
          }}
        >{b.text}</p>
      );
    case 'paragraph':
      return <p key={i} style={flow(b.afterTw)}>{b.runs.map((r, k) => (r.bold ? <b key={k}>{r.text}</b> : <span key={k}>{r.text}</span>))}</p>;
    case 'bullet':
      return (
        <p key={i} style={{ ...flow(b.afterTw), position: 'relative', paddingLeft: tw(T.bullet.leftTw) }}>
          <span style={{ position: 'absolute', left: tw(T.bullet.leftTw - T.bullet.hangingTw) }}>{T.bullet.char}</span>
          {b.runs.map((r) => r.text).join('')}
        </p>
      );
  }
}

type Props = { data: ResumeData; placeholders?: boolean; pageGuides?: boolean; ariaLabel?: string };

export function HarvardSheet({ data, placeholders = false, pageGuides = false, ariaLabel }: Props) {
  const blocks = buildCvBlocks(data, { placeholders });
  return (
    <div
      role="img"
      aria-label={ariaLabel ?? `Vista previa del CV de ${data.header.fullName || 'tu nombre'} en formato Harvard`}
      style={{ containerType: 'inline-size' }}
      className="w-full"
    >
      <div
        aria-hidden
        style={{
          minHeight: `${A4_PAGE_HEIGHT_CQW}cqw`,
          background: pageGuides
            ? `repeating-linear-gradient(to bottom, #fff 0, #fff calc(${A4_PAGE_HEIGHT_CQW}cqw - 1px), #C9CFDA calc(${A4_PAGE_HEIGHT_CQW}cqw - 1px), #C9CFDA ${A4_PAGE_HEIGHT_CQW}cqw)`
            : '#fff',
          color: `#${T.color.text}`,
          fontFamily: `${T.font.pdfEmbedFamily}, ${T.font.family}, Calibri, sans-serif`,
          fontSize: hp(T.sizeHp.body),
          lineHeight: 1.22,
          padding: `${tw(T.page.marginTopTw)} ${tw(T.page.marginRightTw)} ${tw(T.page.marginBottomTw)} ${tw(T.page.marginLeftTw)}`,
          overflowWrap: 'anywhere',
        }}
      >
        {blocks.map(renderBlock)}
      </div>
    </div>
  );
}
