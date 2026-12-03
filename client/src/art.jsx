// Original illustrations drawn for this site (no outside images).

export function GenealogyArt() {
  const Box = ({ x, y, w, text, sub, strong }) => (
    <g>
      <rect x={x} y={y} width={w} height="56" rx="12" fill={strong ? 'var(--green)' : '#fff'} stroke="var(--ink)" strokeWidth="2" />
      <text x={x + w / 2} y={y + (sub ? 24 : 34)} textAnchor="middle" fontSize="18" fontWeight="700" fill={strong ? '#fff' : 'var(--ink)'}>{text}</text>
      {sub && <text x={x + w / 2} y={y + 43} textAnchor="middle" fontSize="13" fill={strong ? '#fff' : '#444'}>{sub}</text>}
    </g>
  );
  return (
    <svg viewBox="0 0 640 380" role="img" aria-labelledby="gen-t gen-d" className="art">
      <title id="gen-t">Family tree from oral tradition</title>
      <desc id="gen-d">Takuruku and Aliwe, parents of Tiv. Tiv and Ayaaya, parents of Ichongo and Ipusu.</desc>
      <g stroke="var(--ink)" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M320 76 V120" /><path d="M320 176 V214" /><path d="M170 214 H470" /><path d="M170 214 V250" /><path d="M470 214 V250" />
      </g>
      <Box x={210} y={20} w={220} text="Takuruku and Aliwe" sub="parents of Tiv" />
      <Box x={210} y={120} w={220} text="Tiv and Ayaaya" sub="the ancestor and his wife" strong />
      <Box x={60} y={250} w={220} text="Ichongo" sub="one great branch" />
      <Box x={360} y={250} w={220} text="Ipusu" sub="the other great branch" />
      <text x="320" y="352" textAnchor="middle" fontSize="13" fill="#444">From oral tradition. Versions differ in the details.</text>
    </svg>
  );
}

export function FarmArt() {
  const mounds = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) {
    const x = 20 + i * 45 + (r % 2) * 22;
    const y = 190 + r * 18;
    mounds.push(<path key={`${r}-${i}`} d={`M${x - 14} ${y} q14 -16 28 0 z`} fill={r % 2 ? '#5b3b22' : '#6e4728'} />);
  }
  const leaf = (x, y, rot, fill = 'var(--leaf)') => (
    <ellipse cx={x} cy={y} rx="22" ry="11" transform={`rotate(${rot} ${x} ${y})`} fill={fill} />
  );
  return (
    <svg viewBox="0 0 640 270" role="img" aria-labelledby="farm-t" className="art">
      <title id="farm-t">Farmland in the Benue valley with a tree, yam ridges and the sun</title>
      <rect width="640" height="270" fill="#eaf3dd" />
      <circle cx="540" cy="58" r="30" fill="#f3c64a" />
      <path d="M0 150 q120 -70 260 -10 t240 -10 t140 10 V270 H0z" fill="#b9d49a" />
      <path d="M0 175 q160 -55 330 -5 t310 0 V270 H0z" fill="#8db36a" />
      <rect x="0" y="182" width="640" height="88" fill="#7aa356" />
      {mounds}
      <rect x="118" y="95" width="10" height="82" fill="var(--ink)" />
      <path d="M123 118 q-26 -18 -34 -40 M123 112 q22 -16 32 -38" stroke="var(--ink)" strokeWidth="5" fill="none" strokeLinecap="round" />
      {leaf(95, 70, -30)}{leaf(150, 66, 30)}{leaf(123, 52, 0)}{leaf(100, 98, -10)}{leaf(148, 96, 12)}
      <circle cx="123" cy="40" r="7" fill="var(--ink)" />
      <circle cx="82" cy="84" r="6" fill="var(--ink)" /><circle cx="164" cy="82" r="6" fill="var(--ink)" />
    </svg>
  );
}
