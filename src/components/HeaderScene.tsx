/**
 * The pixel-art scene behind the header: sky, clouds, hills, trees, grass and
 * a dirt path. Drawn at a small size and scaled up with crisp edges, anchored
 * to the bottom so the ground always shows.
 */
export function HeaderScene({ dark = false }: { dark?: boolean }) {
  if (dark) return <DuskScene />;
  return (
    <svg
      className="header-scene"
      viewBox="0 0 480 30"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="480" height="30" fill="#8fd3f5" />
      <rect y="12" width="480" height="18" fill="#a9e0f7" />
      {/* clouds */}
      <rect x="64" y="3" width="14" height="3" fill="#fff" />
      <rect x="60" y="5" width="24" height="3" fill="#fff" />
      <rect x="58" y="7" width="30" height="2" fill="#e6f4fb" />
      <rect x="226" y="6" width="10" height="2" fill="#fff" />
      <rect x="222" y="8" width="18" height="2" fill="#e6f4fb" />
      <rect x="352" y="2" width="16" height="3" fill="#fff" />
      <rect x="347" y="4" width="28" height="3" fill="#fff" />
      <rect x="344" y="7" width="34" height="2" fill="#e6f4fb" />
      {/* far hills */}
      <polygon
        fill="#6fb2a0"
        points="0,20 18,20 18,16 40,16 40,13 64,13 64,17 96,17 96,20 140,20 140,15 170,15 170,12 196,12 196,16 232,16 232,21 286,21 286,16 316,16 316,13 344,13 344,18 392,18 392,15 424,15 424,19 480,19 480,30 0,30"
      />
      {/* grass and path */}
      <rect y="22" width="480" height="8" fill="#7cc46a" />
      <rect y="22" width="480" height="1" fill="#93d47f" />
      <rect x="252" y="23" width="44" height="7" fill="#e3c08a" />
      <rect x="248" y="26" width="52" height="4" fill="#e3c08a" />
      <rect x="252" y="23" width="44" height="1" fill="#c9a26a" />
      {/* trees */}
      <rect x="22" y="11" width="12" height="9" fill="#2f7d3a" />
      <rect x="19" y="13" width="18" height="6" fill="#2f7d3a" />
      <rect x="24" y="12" width="3" height="3" fill="#4a9e52" />
      <rect x="27" y="20" width="3" height="4" fill="#7a4e2a" />
      <rect x="438" y="9" width="12" height="11" fill="#2f7d3a" />
      <rect x="435" y="12" width="18" height="7" fill="#2f7d3a" />
      <rect x="440" y="10" width="3" height="3" fill="#4a9e52" />
      <rect x="443" y="20" width="3" height="4" fill="#7a4e2a" />
      <rect x="166" y="14" width="8" height="7" fill="#2f7d3a" />
      <rect x="164" y="16" width="12" height="4" fill="#2f7d3a" />
      <rect x="169" y="21" width="2" height="3" fill="#7a4e2a" />
      {/* grass tufts and flowers */}
      <rect x="80" y="25" width="1" height="2" fill="#4f9a45" />
      <rect x="82" y="24" width="1" height="3" fill="#4f9a45" />
      <rect x="140" y="26" width="1" height="2" fill="#4f9a45" />
      <rect x="142" y="25" width="1" height="3" fill="#4f9a45" />
      <rect x="370" y="25" width="1" height="2" fill="#4f9a45" />
      <rect x="372" y="24" width="1" height="3" fill="#4f9a45" />
      <rect x="120" y="27" width="1" height="1" fill="#f25f5c" />
      <rect x="206" y="26" width="1" height="1" fill="#ffd166" />
      <rect x="326" y="27" width="1" height="1" fill="#f25f5c" />
      <rect x="404" y="26" width="1" height="1" fill="#ffd166" />
      <rect y="29" width="480" height="1" fill="#5fa84f" />
    </svg>
  );
}

/** Dark mode: the same route at dusk, with a sunset sky, stars, a moon and dark hills. */
function DuskScene() {
  const stars = [
    [30, 6], [74, 9], [118, 5], [158, 10], [196, 6], [250, 8], [292, 5], [338, 9], [372, 6], [420, 10], [462, 5],
  ];
  return (
    <svg
      className="header-scene"
      viewBox="0 0 480 30"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="480" height="30" fill="#2a1f4d" />
      <rect y="9" width="480" height="4" fill="#3b2a63" />
      <rect y="13" width="480" height="3" fill="#5b3a7a" />
      <rect y="16" width="480" height="3" fill="#8a4f7d" />
      <rect y="19" width="480" height="2" fill="#c86b6b" />
      <rect y="21" width="480" height="9" fill="#e8956b" />
      {/* stars and moon */}
      {stars.map(([x, y]) => (
        <rect key={x} x={x} y={y} width="1" height="1" fill="#fff" />
      ))}
      <rect x="398" y="5" width="6" height="6" fill="#fff1c4" />
      <rect x="397" y="6" width="8" height="4" fill="#fff1c4" />
      <rect x="401" y="6" width="2" height="2" fill="#f0d98c" />
      {/* far and near hills */}
      <polygon
        fill="#3a2a5c"
        points="0,22 18,22 18,18 34,18 34,14 48,14 48,18 70,18 70,21 104,21 104,17 128,17 128,13 146,13 146,17 176,17 176,22 214,22 214,16 238,16 238,12 256,12 256,17 290,17 290,21 330,21 330,16 356,16 356,13 374,13 374,18 420,18 420,15 446,15 446,20 480,20 480,30 0,30"
      />
      <polygon
        fill="#24305a"
        points="0,25 30,25 30,22 62,22 62,24 110,24 110,22 150,22 150,25 200,25 200,22 246,22 246,24 300,24 300,22 340,22 340,25 392,25 392,23 440,23 440,25 480,25 480,30 0,30"
      />
      {/* trees in silhouette */}
      <rect x="22" y="15" width="10" height="8" fill="#1b2446" />
      <rect x="19" y="17" width="16" height="5" fill="#1b2446" />
      <rect x="26" y="23" width="2" height="3" fill="#1b2446" />
      <rect x="436" y="14" width="10" height="9" fill="#1b2446" />
      <rect x="433" y="16" width="16" height="6" fill="#1b2446" />
      <rect x="440" y="23" width="2" height="3" fill="#1b2446" />
      {/* grass and path */}
      <rect y="26" width="480" height="4" fill="#2f6b3a" />
      <rect y="26" width="480" height="1" fill="#3f8a48" />
      <rect x="252" y="26" width="44" height="4" fill="#4d3a2a" />
      <rect x="252" y="26" width="44" height="1" fill="#3d2d20" />
      <rect x="80" y="25" width="1" height="2" fill="#3f8a48" />
      <rect x="142" y="25" width="1" height="2" fill="#3f8a48" />
      <rect x="372" y="25" width="1" height="2" fill="#3f8a48" />
      <rect y="29" width="480" height="1" fill="#1f4a28" />
    </svg>
  );
}
