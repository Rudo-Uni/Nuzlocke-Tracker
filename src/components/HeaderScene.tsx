/**
 * The pixel-art scene behind the header: sky, clouds, hills, trees, grass and
 * a dirt path. Drawn at a small size and scaled up with crisp edges, anchored
 * to the bottom so the ground always shows.
 */
export function HeaderScene() {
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
