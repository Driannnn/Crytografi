'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import StepPlayer from './StepPlayer';

type Mode = 'encrypt' | 'decrypt';

interface Cell {
  char: string; // the character placed in this cell (plain or cipher depending on context)
  rail: number;
  pos: number;
  /**
   * Order in which the cell is filled.
   *  - encrypt: zigzag write order = pos (0..n-1)
   *  - decrypt: row-major fill order (top rail first, left to right)
   */
  fillOrder: number;
  /**
   * Order in which the cell is read.
   *  - encrypt: row-major read order
   *  - decrypt: zigzag read order = pos
   */
  readOrder: number;
}

interface Props {
  mode?: Mode;
}

export default function RailFenceVisualizer({ mode = 'encrypt' }: Props) {
  // Parent remounts per mode (key={`${active}-${mode}`}), so initial state is enough.
  const [text, setText] = useState(mode === 'encrypt' ? 'HELLOWORLD' : 'HOWLELRDLO');
  const [rails, setRails] = useState(3);
  const [step, setStep] = useState(0);

  const isEnc = mode === 'encrypt';

  const cleanText = text;
  const effectiveRails = Math.max(2, Math.min(rails, cleanText.length || 2));

  /**
   * Compute the zigzag rail layout (rail index for each text position).
   * This is the same shape regardless of encrypt/decrypt direction.
   */
  const railOf = useMemo(() => {
    const out: number[] = [];
    let r = 0;
    let dir = 1;
    for (let i = 0; i < cleanText.length; i++) {
      out.push(r);
      if (r === 0) dir = 1;
      else if (r === effectiveRails - 1) dir = -1;
      r += dir;
    }
    return out;
  }, [cleanText.length, effectiveRails]);

  /**
   * Build cells.
   * - Encrypt: pos i has char text[i], filled in zigzag order = i,
   *            readOrder = position of (rail,pos) in row-major sweep.
   * - Decrypt: cipher chars are placed row-major into the zigzag template,
   *            then read zigzag order to recover plaintext.
   */
  const cells = useMemo<Cell[]>(() => {
    const n = cleanText.length;
    if (n === 0) return [];

    // Row-major iteration order over zigzag positions.
    const rowMajorPositions: number[] = [];
    for (let r = 0; r < effectiveRails; r++) {
      for (let p = 0; p < n; p++) if (railOf[p] === r) rowMajorPositions.push(p);
    }

    if (isEnc) {
      // char at pos = text[pos], fill order = pos (zigzag write),
      // read order = rank in rowMajorPositions
      const readRank: number[] = new Array(n).fill(0);
      rowMajorPositions.forEach((pos, idx) => (readRank[pos] = idx));
      return Array.from({ length: n }, (_, p) => ({
        char: cleanText[p],
        rail: railOf[p],
        pos: p,
        fillOrder: p,
        readOrder: readRank[p],
      }));
    }

    // Decrypt: place cipher chars in zigzag template using row-major order.
    // cipher index k → (rail, pos) = rowMajorPositions[k]
    const charAtPos: string[] = new Array(n).fill('');
    const fillOrderAtPos: number[] = new Array(n).fill(0);
    rowMajorPositions.forEach((pos, idx) => {
      charAtPos[pos] = cleanText[idx];
      fillOrderAtPos[pos] = idx;
    });
    return Array.from({ length: n }, (_, p) => ({
      char: charAtPos[p],
      rail: railOf[p],
      pos: p,
      fillOrder: fillOrderAtPos[p],
      readOrder: p, // zigzag read for plaintext recovery
    }));
  }, [cleanText, effectiveRails, railOf, isEnc]);

  // Phase 1: filling (cleanText.length steps)
  // Phase 2: reading (cleanText.length steps)
  const fillPhaseLen = cleanText.length;
  const readPhaseLen = cleanText.length;
  const total = fillPhaseLen + readPhaseLen + 1;

  const fillFilled = Math.min(step, fillPhaseLen);
  const readFilled = Math.max(0, Math.min(step - fillPhaseLen, readPhaseLen));
  const phase: 'fill' | 'read' | 'done' =
    step <= fillPhaseLen ? 'fill' : step >= total - 1 ? 'done' : 'read';

  // Read order list of cells for output accumulation
  const readOrderedCells = useMemo(
    () => [...cells].sort((a, b) => a.readOrder - b.readOrder),
    [cells]
  );

  const outSoFar = readOrderedCells
    .slice(0, readFilled)
    .map((c) => c.char)
    .join('');
  const outFinal = readOrderedCells.map((c) => c.char).join('');

  const cellAt = (r: number, p: number): Cell | undefined =>
    cells.find((c) => c.rail === r && c.pos === p);

  const activeReadCell =
    phase === 'read' && readFilled > 0 ? readOrderedCells[readFilled - 1] : null;

  // Active fill cell (the most recently filled in phase 1)
  const activeFillCell = useMemo(() => {
    if (phase === 'fill' && fillFilled > 0) {
      return cells.find((c) => c.fillOrder === fillFilled - 1) ?? null;
    }
    return null;
  }, [cells, fillFilled, phase]);

  const phaseLabel = (() => {
    if (phase === 'done') return 'Selesai';
    if (isEnc) {
      return phase === 'fill' ? 'Fase 1 · Tulis Zigzag' : 'Fase 2 · Baca Baris-per-Baris';
    }
    return phase === 'fill'
      ? 'Fase 1 · Isi Baris-per-Baris'
      : 'Fase 2 · Baca Zigzag → Plaintext';
  })();

  const phaseDesc = isEnc
    ? 'Tulis teks menyusuri rel atas–bawah, lalu baca semua karakter rel paling atas dahulu.'
    : 'Isi sel zigzag mengikuti urutan baris (dari rel atas), lalu baca menyusuri zigzag untuk memulihkan plaintext.';

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">
            {isEnc ? 'Plaintext' : 'Ciphertext'}
          </label>
          <input
            value={text}
            maxLength={20}
            onChange={(e) => {
              setText(e.target.value);
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-400 uppercase tracking-widest">Rails (N)</label>
          <input
            type="number"
            min={2}
            max={6}
            value={rails}
            onChange={(e) => {
              setRails(Math.max(2, Math.min(6, Number(e.target.value) || 2)));
              setStep(0);
            }}
            className="cyber-input w-full px-3 py-2 text-sm font-mono"
          />
          <p className="text-[0.65rem] text-gray-500">Range: 2–6 untuk visual.</p>
        </div>
      </div>

      <StepPlayer
        step={step}
        total={total}
        onChange={setStep}
        label={phaseLabel}
        description={phaseDesc}
      />

      {/* Grid */}
      <div className="overflow-x-auto">
        <div className="inline-block">
          {Array.from({ length: effectiveRails }).map((_, r) => (
            <div key={r} className="flex gap-1.5 mb-1.5">
              {Array.from({ length: cleanText.length }).map((__, p) => {
                const cell = cellAt(r, p);
                const isFilled = cell ? cell.fillOrder < fillFilled : false;
                const isCurrentFill =
                  cell && phase === 'fill' && fillFilled > 0 && cell.fillOrder === fillFilled - 1;
                const isCurrentRead =
                  cell &&
                  phase === 'read' &&
                  readFilled > 0 &&
                  readOrderedCells[readFilled - 1].rail === r &&
                  readOrderedCells[readFilled - 1].pos === p;
                const isReadDone =
                  cell &&
                  phase !== 'fill' &&
                  readOrderedCells.slice(0, readFilled).some((rd) => rd.rail === r && rd.pos === p);

                if (!cell) {
                  return (
                    <div
                      key={p}
                      className="w-11 h-11 rounded-md border border-dashed border-[rgba(0,240,255,0.07)]"
                    />
                  );
                }

                return (
                  <motion.div
                    key={p}
                    animate={
                      isCurrentRead || isCurrentFill ? { scale: [0.85, 1.2, 1] } : {}
                    }
                    transition={{ duration: 0.4 }}
                    className={`viz-cell w-11 h-11 rounded-md border flex items-center justify-center transition-all ${
                      isCurrentRead
                        ? 'border-[#00ff41] bg-[rgba(0,255,65,0.22)] neon-glow-green text-white'
                        : isReadDone
                        ? 'border-[#00ff41] bg-[rgba(0,255,65,0.08)] text-[#7fff9d]'
                        : isCurrentFill
                        ? 'border-[#00f0ff] bg-[rgba(0,240,255,0.22)] neon-glow-blue text-white'
                        : isFilled
                        ? 'border-[#00f0ff] bg-[rgba(0,240,255,0.1)] text-[#9dfaff]'
                        : 'border-dashed border-[rgba(0,240,255,0.1)] text-gray-600'
                    }`}
                  >
                    {isFilled || isCurrentFill ? cell.char : '·'}
                  </motion.div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Active marker */}
      {activeFillCell && (
        <motion.div
          key={`fill-${activeFillCell.rail}-${activeFillCell.pos}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-3.5 font-mono text-base flex flex-wrap items-center gap-2 tracking-wide"
        >
          <span className="viz-label">{isEnc ? 'Tulis' : 'Isi'}</span>
          <span className="text-[#9dfaff] font-semibold">rail {activeFillCell.rail}</span>
          <span className="text-gray-300">→ posisi {activeFillCell.pos}</span>
          <span className="text-gray-300">→</span>
          <span className="text-[#9dfaff] font-semibold text-lg">{activeFillCell.char}</span>
        </motion.div>
      )}

      {activeReadCell && (
        <motion.div
          key={`read-${activeReadCell.rail}-${activeReadCell.pos}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-3.5 font-mono text-base flex flex-wrap items-center gap-2 tracking-wide"
        >
          <span className="viz-label">Membaca</span>
          <span className="text-[#dba9ff] font-semibold">rail {activeReadCell.rail}</span>
          <span className="text-gray-300">→ posisi asli {activeReadCell.pos}</span>
          <span className="text-gray-300">→ keluarkan</span>
          <span className="text-[#7fff9d] font-semibold text-lg">{activeReadCell.char}</span>
        </motion.div>
      )}

      {/* Output accumulator */}
      <div>
        <div className="viz-label mb-2">{isEnc ? 'Ciphertext' : 'Plaintext (recovered)'}</div>
        <div className="font-mono text-base break-all glass-card p-4 min-h-[3.25rem] tracking-wider">
          <span className="text-[#7fff9d] font-semibold">{outSoFar}</span>
          <span className="text-gray-600">
            {phase !== 'done' && outSoFar.length < outFinal.length ? '_' : ''}
          </span>
        </div>
      </div>

      {phase === 'done' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-4 border border-[#00ff41]"
        >
          <div className="viz-label mb-2">Hasil akhir</div>
          <div className="font-mono text-xl break-all tracking-wider">
            <span className="text-gray-200">{text}</span>
            <span className="text-[#9dfaff] mx-2 font-bold">→</span>
            <span className="text-[#7fff9d] font-semibold">{outFinal}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
