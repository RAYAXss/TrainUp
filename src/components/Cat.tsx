/** Ginger, la mascotte : un chat roux à lunettes de soleil, entièrement en SVG. */
export type Pose = "wave" | "cheer" | "read" | "oops" | "cool" | "grad" | "sleep" | "think";

const INK = "#33190f", FUR = "#f58f35", DARK = "#d9681c", CREAM = "#ffedd6", PINK = "#f2938a", LENS = "#12262d", LIGHT = "#ffb365", TEAL = "#13838d", GOLD = "#ffd23f";

/** Membre : trait épais cerné, extrémité (patte) crème */
function Limb({ d, w = 25, className, paw }: { d: string; w?: number; className?: string; paw?: [number, number] }) {
  return (
    <g className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={w + 9} />
      {paw && <circle cx={paw[0]} cy={paw[1]} r={w / 2 + 6} fill={CREAM} stroke={INK} strokeWidth={4.5} />}
      <path d={d} stroke={FUR} strokeWidth={w} />
      {paw && <circle cx={paw[0]} cy={paw[1]} r={w / 2 + 3.7} fill={CREAM} />}
      {paw && <path d={`M${paw[0] - 5} ${paw[1] - 9}v7M${paw[0] + 5} ${paw[1] - 9}v7`} stroke={INK} strokeWidth={3} />}
    </g>
  );
}

export function Head({ pose }: { pose: Pose }) {
  const oops = pose === "oops";
  const asleep = pose === "sleep";
  const open = pose === "cheer" || pose === "wave" || pose === "grad";
  // Les lunettes glissent sur le nez (oups) ou remontent sur le front (sieste)
  const slide = oops ? "translate(0 25)" : asleep ? "translate(0 -26)" : undefined;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* Oreilles */}
      <g stroke={INK} strokeWidth={5}>
        <path d="M54 68C46 40 46 20 54 10c4-4 9-3 13 0 14 10 28 22 38 34Z" fill={FUR} />
        <path d="M186 68c8-28 8-48 0-58-4-4-9-3-13 0-14 10-28 22-38 34Z" fill={FUR} />
      </g>
      <path d="M62 50c-3-13-3-21 0-27 8 6 15 12 22 19Z" fill={PINK} />
      <path d="M178 50c3-13 3-21 0-27-8 6-15 12-22 19Z" fill={PINK} />
      <path d="M62 52l3-13 6 8 6-9 5 12ZM178 52l-3-13-6 8-6-9-5 12Z" fill={CREAM} />
      {/* Mèche */}
      <path d="M106 36c-4-11 0-20 7-25 0 6 2 10 5 12 1-7 6-13 13-15-2 9 2 17 3 28Z" fill={FUR} stroke={INK} strokeWidth={5} />
      {/* Visage, avec touffes aux joues */}
      <path d="M120 32c44 0 73 22 75 58l11 9-10 5 6 12-14 1c-11 24-37 35-68 35s-57-11-68-35l-14-1 6-12-10-5 11-9c2-36 31-58 75-58Z"
        fill={FUR} stroke={INK} strokeWidth={5} />
      {/* Volume : lumière en haut, ombre sous les joues */}
      <path d="M66 60c10-16 30-24 54-24s44 8 54 24c-12-10-32-16-54-16s-42 6-54 16Z" fill={LIGHT} />
      <path d="M56 121c13 20 37 29 64 29s51-9 64-29c-14 13-38 20-64 20s-50-7-64-20Z" fill={DARK} opacity={.55} />
      {/* Rayures */}
      <g fill={DARK}>
        <path d="M113 35c4-1 10-1 14 0l-4 24c-1 4-5 4-6 0Z" />
        <path d="M92 39l12-3 2 17c0 4-4 5-6 1ZM148 39l-12-3-2 17c0 4 4 5 6 1Z" />
        <path d="M50 118l22-3c4 0 4 5 1 6l-18 5ZM190 118l-22-3c-4 0-4 5-1 6l18 5Z" />
      </g>
      {/* Museau */}
      <path d="M120 103c-22-3-38 8-38 21 0 15 17 25 38 25s38-10 38-25c0-13-16-24-38-21Z" fill={CREAM} />
      <g fill={PINK} opacity={.55}><ellipse cx="68" cy="117" rx="9" ry="5.5" /><ellipse cx="172" cy="117" rx="9" ry="5.5" /></g>
      {asleep && <path d="M76 88q14 11 28 0M136 88q14 11 28 0" fill="none" stroke={INK} strokeWidth={5} />}
      {oops ? (
        <>
          <g fill="#fff" stroke={INK} strokeWidth={4}><ellipse cx="91" cy="77" rx="15" ry="17" /><ellipse cx="149" cy="77" rx="15" ry="17" /></g>
          <g fill={INK}><circle cx="94" cy="80" r="8" /><circle cx="146" cy="80" r="8" /></g>
          <g fill="#fff"><circle cx="97" cy="76" r="3" /><circle cx="149" cy="76" r="3" /></g>
          <path d="M76 55q12-9 25-2M164 55q-12-9-25-2" fill="none" stroke={INK} strokeWidth={5} />
        </>
      ) : null}
      {/* Bouche */}
      {open ? (
        <>
          <path d="M101 122q19 9 38 0c0 15-8 23-19 23s-19-8-19-23Z" fill="#7c2418" stroke={INK} strokeWidth={4} />
          <path d="M109 139q11-9 22 0c-3 3-7 4-11 4s-8-1-11-4Z" fill={PINK} />
        </>
      ) : oops
        ? <path d="M106 134q7-8 14 0t14 0" fill="none" stroke={INK} strokeWidth={4} />
        : asleep ? <path d="M108 124q6 7 12 1 6 6 12-1" fill="none" stroke={INK} strokeWidth={4.5} />
        : <path d="M100 122q9 12 20 2 11 10 22-4" fill="none" stroke={INK} strokeWidth={4.5} />}
      {/* Lunettes de soleil */}
      <g className="cat-shades" transform={slide}>
        <path d="M46 72l14 2M194 72l-14 2" stroke={INK} strokeWidth={8} fill="none" />
        <path d="M56 66c18-4 38-4 56 0 5 1 11 1 16 0 18-4 38-4 56 0 3 1 4 3 4 6-2 23-12 35-30 35-17 0-27-9-31-27-1-5-13-5-14 0-4 18-14 27-31 27-18 0-28-12-30-35 0-3 1-5 4-6Z"
          fill={LENS} stroke={INK} strokeWidth={5} />
        <path d="M64 86c5 11 12 15 22 15 9 0 16-5 21-14-7 5-14 7-22 7s-15-3-21-8ZM176 86c-5 11-12 15-22 15-9 0-16-5-21-14 7 5 14 7 22 7s15-3 21-8Z" fill="#1f5964" />
        <path d="M59 69c17-3 34-3 51 0M130 69c17-3 34-3 51 0" stroke="#3b7780" strokeWidth={3.5} fill="none" />
        <path d="M66 94l16-19M76 99l19-23M141 94l16-19M151 99l19-23" stroke="#fff" strokeOpacity={.55} strokeWidth={5} fill="none" />
      </g>
      <path d="M112 109q8-4 16 0c1 5-4 10-8 10s-9-5-8-10Z" fill={PINK} stroke={INK} strokeWidth={3.5} transform={oops ? "translate(0 13)" : undefined} />
      {/* Moustaches */}
      <path d="M74 126l-32 5M75 134l-28 13M166 126l32 5M165 134l28 13" stroke={INK} strokeWidth={3} fill="none" />
      {oops && <path d="M196 44c7 10 10 15 10 20a9 9 0 0 1-19 0c0-5 3-10 9-20Z" fill="#7fd3ea" stroke={INK} strokeWidth={4} />}
    </g>
  );
}

function Body() {
  return (
    <>
      <path d="M120 128c36 0 54 34 56 74 1 28-14 42-56 42s-57-14-56-42c2-40 20-74 56-74Z" fill={FUR} stroke={INK} strokeWidth={5} />
      <path d="M120 156c21 0 31 22 31 46 0 26-10 39-31 39s-31-13-31-39c0-24 10-46 31-46Z" fill={CREAM} />
      <path d="M72 226c10 12 27 16 48 16s38-4 48-16c-12 7-28 9-48 9s-36-2-48-9Z" fill={DARK} opacity={.5} />
      <g fill={DARK}><path d="M67 189l17 3c4 1 3 6 0 6l-18 0ZM173 189l-17 3c-4 1-3 6 0 6l18 0ZM66 208l16 1c4 0 4 6 0 6l-15 1ZM174 208l-16 1c-4 0-4 6 0 6l15 1Z" /></g>
      <g fill={CREAM} stroke={INK} strokeWidth={5}><ellipse cx="90" cy="242" rx="24" ry="13" /><ellipse cx="150" cy="242" rx="24" ry="13" /></g>
      <path d="M83 236v8M95 236v8M145 236v8M157 236v8" stroke={INK} strokeWidth={3} strokeLinecap="round" />
    </>
  );
}

/** Bandana et médaille : la bulle noircie de TrainUp */
function Scarf({ medal }: { medal?: boolean }) {
  return (
    <g stroke={INK} strokeLinejoin="round" strokeLinecap="round">
      <path d="M80 146c20 14 60 14 80 0l7 15c-13 11-29 16-47 16s-34-5-47-16Z" fill={TEAL} strokeWidth={5} />
      <path d="M88 163c20 9 44 9 64 0" stroke="#7fd6d8" strokeWidth={3} fill="none" />
      {medal && <path d="M106 174l8 26h12l8-26" fill="#b3366b" strokeWidth={4.5} />}
      <circle cx="120" cy={medal ? 208 : 183} r={medal ? 20 : 11} fill={GOLD} strokeWidth={4.5} />
      <path d={medal ? "M111 208l6 7 12-14" : "M115 183l4 4 7-8"} fill="none" strokeWidth={medal ? 5 : 3.5} />
    </g>
  );
}

export function Cat({ pose = "cool", className = "", title }: { pose?: Pose; className?: string; title?: string }) {
  return (
    <svg className={`cat cat-${pose} ${className}`} viewBox={pose === "grad" ? "0 -22 250 284" : "0 0 250 262"} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g className="cat-tail" fill="none" strokeLinecap="round">
        <path d="M160 232c44 8 66-10 62-38-3-20-24-20-22-40" stroke={INK} strokeWidth={29} />
        <path d="M160 232c44 8 66-10 62-38-3-20-24-20-22-40" stroke={FUR} strokeWidth={20} />
        <path d="M203 170c-2-5-3-10-3-16" stroke={CREAM} strokeWidth={20} />
        <path d="M211 208l20-2M205 184l15-8" stroke={DARK} strokeWidth={7} />
      </g>
      <Body />
      <Scarf medal={pose === "grad"} />
      {(pose === "wave" || pose === "grad" || pose === "think") && <Limb d="M78 172c-10 12-12 24-8 36" paw={[72, 214]} />}
      {(pose === "oops" || pose === "sleep") && <><Limb d="M78 172c-10 12-12 24-6 34" paw={[76, 210]} /><Limb d="M162 172c10 12 12 24 6 34" paw={[164, 210]} /></>}
      {pose === "cheer" && <><Limb className="cat-arm-l" d="M76 172C56 160 38 146 28 124" paw={[25, 116]} /><Limb className="cat-arm-r" d="M164 172c20-12 38-26 48-48" paw={[215, 116]} /></>}
      <g className="cat-nod"><Head pose={pose} />
        {pose === "grad" && (
          <g stroke={INK} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round">
            <path d="M82 24v24c22 11 54 11 76 0V24Z" fill="#0d4a53" />
            <path d="M120-14l80 25-80 26-80-26Z" fill={TEAL} />
            <path d="M120 11l62 14v24" fill="none" stroke={INK} strokeWidth={8} /><path d="M120 11l62 14v24" fill="none" stroke={GOLD} strokeWidth={3.5} />
            <path d="M177 48h10l3 17h-16Z" fill={GOLD} strokeWidth={4} />
          </g>
        )}
      </g>
      {pose === "think" && <Limb d="M166 178c12 10 14-2 -12 -18" paw={[146, 153]} />}
      {pose === "think" && <path d="M206 44c0-13 21-14 21 0 0 9-10 9-10 18M217 73v1" fill="none" stroke={GOLD} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
      {pose === "sleep" && <path className="cat-zzz" d="M196 52h16l-16 18h16M220 18h20l-20 22h20" fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
      {(pose === "wave" || pose === "grad") && <Limb className="cat-arm-r" d="M164 176c24-4 40-18 46-42" paw={[213, 126]} />}
      {pose === "cool" && <><Limb d="M76 176c4 18 20 26 44 24" paw={[126, 198]} /><Limb d="M164 176c-4 22-20 34-44 34" paw={[110, 211]} /></>}
      {pose === "read" && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M120 180c-20-12-42-14-62-9v55c20-5 42-3 62 9 20-12 42-14 62-9v-55c-20-5-42-3-62 9Z" fill="#0a5c66" stroke={INK} strokeWidth={5} />
          <path d="M120 180v54" stroke={INK} strokeWidth={5} />
          <circle cx="89" cy="201" r="9" fill="none" stroke="#fff" strokeWidth={4} /><circle cx="151" cy="201" r="10" fill="#ffd23f" />
          <Limb d="M66 184l-3 12" w={20} paw={[62, 204]} /><Limb d="M174 184l3 12" w={20} paw={[178, 204]} />
        </g>
      )}
      {pose === "cheer" && (
        <g className="cat-confetti">
          <circle cx="14" cy="70" r="6" fill="#ffd23f" /><circle cx="236" cy="62" r="7" fill="#2f9aa0" /><circle cx="30" cy="26" r="5" fill="#2f9aa0" />
          <circle cx="216" cy="18" r="5" fill="#ffd23f" /><path d="M6 100l9 7M240 92l-8 8" stroke={PINK} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** Tête seule : logo, avatar */
export function CatHead({ className = "", pose = "cool" }: { className?: string; pose?: Pose }) {
  return <svg className={`cat-head ${className}`} viewBox="28 2 184 156" aria-hidden="true"><Head pose={pose} /></svg>;
}
