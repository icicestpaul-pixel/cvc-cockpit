import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BomLine } from '../../core/types';
import { ROBINETTERIE, coefPuissance, fabricantDe, normaliser, packRadiateur, type CatalogueRadiateurs, type ChoixRadiateur } from './regles';

export type DemandePrix = { entreprise: string; fournisseur: string; contact: string; avant: string; lieu: string; message: string; sans: string[] };
export const DEMANDE_VIDE: DemandePrix = { entreprise: '', fournisseur: '', contact: '', avant: '', lieu: '', message: '', sans: [] };

/** Lignes actives du listing, regroupées par marque. */
export function parMarque(lignes: BomLine[]): [string, BomLine[]][] {
  const g = new Map<string, BomLine[]>();
  for (const l of lignes) {
    if (l.removed || l.qty <= 0) continue;
    const b = l.manual ? 'Autres' : l.manufacturer;
    g.set(b, [...(g.get(b) ?? []), l]);
  }
  return [...g].sort((a, b) => Number(a[0] === 'Autres') - Number(b[0] === 'Autres'));
}

const txt = (s: string): string => s.replace(/[\u202f\u00a0\u2009]/g, ' ').replace(/\u2212/g, '-');
const aConfirmer = (l: BomLine): boolean => l.status === 'to_confirm' || (l.note ?? '').includes('À confirmer');

/** Enregistre le PDF : toutes les références, colonnes de prix vides, puis la répartition par pièce. */
export async function telechargerDemande(
  projet: string, lignes: BomLine[], radiateurs: ChoixRadiateur[], cat: CatalogueRadiateurs | null, dp: DemandePrix,
): Promise<void> {
  const groupes = parMarque(lignes).filter(([b]) => !dp.sans.includes(b));
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const navy: [number, number, number] = [7, 25, 54];
  const gris: [number, number, number] = [90, 104, 125];
  const noir: [number, number, number] = [15, 23, 42];
  const trait: [number, number, number] = [226, 232, 240];
  const finTable = (): number => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  doc.setFont('helvetica', 'bold').setFontSize(20).setTextColor(...navy).text('Demande de prix', 15, 22);
  doc.setFontSize(10);
  if (dp.entreprise) doc.text(doc.splitTextToSize(txt(dp.entreprise), 70), 195, 21, { align: 'right' });
  let y = 31;
  const info = (titre: string, v: string): void => {
    if (!v) return;
    doc.setFont('helvetica', 'normal').setTextColor(...gris).text(titre, 15, y);
    const k = doc.splitTextToSize(txt(v), 130) as string[];
    doc.setTextColor(...noir).text(k, 62, y);
    y += k.length * 5;
  };
  const jour = (d: Date): string => d.toLocaleDateString('fr-FR');
  info('Date', jour(new Date()));
  info('Projet', projet);
  info('Fournisseur', dp.fournisseur);
  info('Contact', dp.contact);
  info('Réponse souhaitée avant le', dp.avant ? jour(new Date(`${dp.avant}T12:00:00`)) : '');
  info('Lieu de livraison', dp.lieu);
  const para = (s: string): void => {
    const k = doc.splitTextToSize(txt(s), 180) as string[];
    y += 2;
    if (y + k.length * 5 > 280) { doc.addPage(); y = 22; }
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...noir).text(k, 15, y);
    y += k.length * 5;
  };
  y += 2;
  para(dp.message || 'Bonjour, merci de nous transmettre vos meilleurs prix nets HT et vos délais pour le matériel ci-dessous.');
  const commun = {
    margin: { left: 15, right: 15, top: 18, bottom: 20 }, theme: 'plain' as const, rowPageBreak: 'avoid' as const,
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2, textColor: noir, lineColor: trait, lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: navy, textColor: 255, fontStyle: 'bold' as const },
  };
  // Colonne Référence : assez large pour que chaque référence tienne sur une seule ligne.
  doc.setFont('helvetica', 'normal').setFontSize(9);
  const largeurRef = Math.max(
    38,
    ...groupes.flatMap(([, ls]) => ls.map((l) => doc.getTextWidth(txt(l.reference || '-')) + 5)),
  );
  // Largeur limitée à 64 mm pour laisser de la place à la désignation ; au-delà, la police de la référence baisse un peu.
  let refWidth = Math.min(64, Math.ceil(largeurRef));
  let refFont = 9;
  if (largeurRef > refWidth) {
    const brut = (9 * (refWidth - 5)) / (largeurRef - 5);
    if (brut < 6.5) {
      refWidth = Math.min(84, Math.ceil(largeurRef));
      refFont = Math.max(5.5, Math.floor(((9 * (refWidth - 5)) / (largeurRef - 5)) * 10) / 10);
    } else {
      refFont = Math.floor(brut * 10) / 10;
    }
  }
  let i = 0;
  autoTable(doc, {
    ...commun, startY: y + 2,
    head: [['N°', 'Référence', 'Désignation', 'Qté', 'PU net HT', 'Total net HT']],
    body: groupes.flatMap(([b, ls]) => [
      [{ content: txt(b), colSpan: 6, styles: { fillColor: [233, 239, 248] as [number, number, number], fontStyle: 'bold' as const, textColor: navy } }],
      ...ls.map((l) => [String((i += 1)), l.reference || '-', l.designation + (aConfirmer(l) ? ' (à confirmer)' : ''), l.qty.toLocaleString('fr-FR'), '', ''].map(txt)),
    ]),
    foot: [[{ content: 'Total net HT', colSpan: 5, styles: { halign: 'right' as const } }, '']],
    showFoot: 'lastPage',
    footStyles: { textColor: navy, fontStyle: 'bold', lineColor: trait, lineWidth: 0.2 },
    columnStyles: {
      0: { cellWidth: 9 }, 1: { cellWidth: refWidth, fontSize: refFont }, 3: { halign: 'right', cellWidth: 13 },
      4: { cellWidth: 23, lineWidth: { bottom: 0.2, left: 0.2 } }, 5: { cellWidth: 26, lineWidth: { bottom: 0.2, left: 0.2 } },
    },
    didParseCell: (c) => { if (c.section === 'head' && c.column.index > 2) c.cell.styles.halign = 'right'; },
  });
  y = finTable() + 10;
  const retenus = cat ? radiateurs.filter((e) => { const m = cat.tailles.get(normaliser(e, cat).code)?.m; return !m || !dp.sans.includes(fabricantDe(m)); }) : [];
  if (cat && retenus.length > 0) {
    if (y > 240) { doc.addPage(); y = 22; }
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...navy).text('Répartition des radiateurs par pièce', 15, y);
    const retirees = new Set(lignes.filter((l) => l.removed).map((l) => l.productId));
    // Le pack tel que l'utilisateur l'a modifié : quantités saisies et lignes retirées (quantité 0).
    const rolesRob = new Set(['tete', 'corps', 'retour', 'kit', 'kit+', 'module']);
    const body: string[][] = [];
    for (const e of retenus) {
      const r = normaliser(e, cat);
      const t = cat.tailles.get(r.code);
      const pack = packRadiateur(r, cat).filter((k) => !retirees.has(k.code));
      const qteRad = pack.find((k) => k.code === r.code)?.n ?? 0;
      if (qteRad <= 0) continue;
      const rob = pack
        .filter((k) => rolesRob.has(ROBINETTERIE[k.code]?.role ?? ''))
        .map((k) => {
          const ref = cat.produits.get(k.code)?.reference ?? '';
          return ref ? `${ref}${k.n > 1 ? ` x ${k.n}` : ''}` : '';
        });
      body.push([
        r.piece || '-', `${t?.k.ref ?? ''} (${cat.produits.get(r.code)?.designation ?? ''})`,
        String(qteRad), t?.k.p75 ? Math.round(t.k.p75 * coefPuissance(r, t.m) * qteRad).toLocaleString('fr-FR') : '-',
        rob.filter(Boolean).join(' + ') || '-',
      ].map(txt));
    }
    autoTable(doc, {
      ...commun, startY: y + 3,
      head: [['Pièce', 'Radiateur', 'Qté', 'W 75/65/20', 'Robinetterie']],
      body,
      columnStyles: { 0: { cellWidth: 32 }, 2: { halign: 'right', cellWidth: 12 }, 3: { halign: 'right', cellWidth: 23 }, 4: { cellWidth: 45 } },
      didParseCell: (c) => { if (c.section === 'head' && (c.column.index === 2 || c.column.index === 3)) c.cell.styles.halign = 'right'; },
    });
    y = finTable() + 8;
  }
  if (groupes.some(([, ls]) => ls.some(aConfirmer))) para('Lignes "à confirmer" : merci de valider la référence ou la compatibilité avec le radiateur indiqué avant de chiffrer.');
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...gris).text(txt(`${projet || 'Demande de prix'}, page ${p} / ${n}`), 195, 290, { align: 'right' });
  }
  const nom = projet.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  doc.save(`demande-de-prix-${nom || 'projet'}.pdf`);
}
