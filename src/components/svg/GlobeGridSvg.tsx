import type { GlobePickerMode } from '../../types/test';

interface GlobeGridSvgProps {
  mode: GlobePickerMode;
  selectedZoneId?: string;
  correctZoneId?: string;
  showResult?: boolean;
  disabled?: boolean;
  onSelect?: (zoneId: string) => void;
  compact?: boolean;
}

const LATITUDE_LINES = [
  { id: 'arctic-circle', y: 54, label: '66,5° N', dashed: true },
  { id: 'tropic-cancer', y: 84, label: '23,5° N', dashed: true },
  { id: 'equator', y: 110, label: '0°', dashed: false },
  { id: 'tropic-capricorn', y: 136, label: '23,5° S', dashed: true },
  { id: 'antarctic-circle', y: 166, label: '66,5° S', dashed: true },
];

export function GlobeGridSvg({
  mode,
  selectedZoneId,
  correctZoneId,
  showResult = false,
  disabled = false,
  onSelect,
  compact = false,
}: GlobeGridSvgProps) {
  const interactive = Boolean(onSelect) && !disabled;

  const zoneFill = (zoneId: string, baseOpacity = 0.08) => {
    const isSelected = selectedZoneId === zoneId;
    const isCorrect = correctZoneId === zoneId;

    if (showResult) {
      if (isCorrect) return 'rgba(16, 185, 129, 0.45)';
      if (isSelected && !isCorrect) return 'rgba(244, 63, 94, 0.45)';
    }
    if (isSelected) return 'rgba(79, 70, 229, 0.36)';
    return `rgba(79, 70, 229, ${baseOpacity})`;
  };

  const zoneStroke = (zoneId: string) => {
    const isSelected = selectedZoneId === zoneId;
    const isCorrect = correctZoneId === zoneId;

    if (showResult) {
      if (isCorrect) return '#059669';
      if (isSelected && !isCorrect) return '#e11d48';
    }
    if (isSelected) return '#4f46e5';
    return 'transparent';
  };

  const renderInteractiveClick = (zoneId: string) => ({
    role: interactive ? ('button' as const) : undefined,
    tabIndex: interactive ? 0 : undefined,
    onClick: () => interactive && onSelect?.(zoneId),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (interactive && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onSelect?.(zoneId);
      }
    },
    className: interactive ? 'cursor-pointer focus:outline-none' : '',
  });

  return (
    <div className={`mx-auto w-full ${compact ? 'max-w-[230px]' : 'max-w-[340px]'}`}>
      <svg
        viewBox="0 0 320 220"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Globe grid"
      >
        <defs>
          <clipPath id="globeClip">
            <ellipse cx="160" cy="110" rx="135" ry="92" />
          </clipPath>
        </defs>

        {/* Ocean base */}
        <ellipse cx="160" cy="110" rx="135" ry="92" fill="#e0f2fe" stroke="#64748b" strokeWidth="2" />

        {/* Stylized continent shapes */}
        <g clipPath="url(#globeClip)" fill="#bbf7d0" stroke="#86efac" strokeWidth="1">
          {/* North America */}
          <path d="M52,55 C68,45 96,46 108,60 C112,72 95,82 88,94 C78,94 64,84 56,70 Z" />
          {/* South America */}
          <path d="M92,102 C106,104 118,118 114,136 C108,154 98,170 92,172 C88,154 84,122 92,102 Z" />
          {/* Europe */}
          <path d="M148,50 C166,44 184,48 188,62 C180,72 156,74 148,66 Z" />
          {/* Africa */}
          <path d="M148,80 C168,78 186,88 190,104 C186,126 176,150 164,152 C154,142 146,118 144,96 Z" />
          {/* Asia */}
          <path d="M188,46 C224,42 258,56 266,80 C252,96 226,104 198,94 C186,80 184,62 188,46 Z" />
          {/* Australia */}
          <path d="M230,132 C248,128 262,138 258,152 C246,158 230,152 228,140 Z" />
          {/* Antarctica */}
          <path d="M70,190 C130,182 195,182 250,190 L250,205 L70,205 Z" fill="#f1f5f9" stroke="#cbd5e1" />
        </g>

        {/* Grid lines */}
        <g clipPath="url(#globeClip)">
          {/* Prime Meridian */}
          <line x1="160" y1="18" x2="160" y2="202" stroke="#475569" strokeWidth="1.5" />
          {/* Latitude parallels */}
          {LATITUDE_LINES.map((line) => (
            <line
              key={line.id}
              x1="25"
              y1={line.y}
              x2="295"
              y2={line.y}
              stroke={line.id === 'equator' ? '#dc2626' : '#64748b'}
              strokeWidth={line.id === 'equator' ? '2' : '1.2'}
              strokeDasharray={line.dashed ? '4 4' : undefined}
            />
          ))}
        </g>

        {/* Interactive Mode Overlays */}
        {mode === 'hemisphere-ns' && (
          <g clipPath="url(#globeClip)">
            <rect
              x="25"
              y="18"
              width="270"
              height="92"
              fill={zoneFill('N', 0.06)}
              stroke={zoneStroke('N')}
              strokeWidth="3"
              aria-label="Pohjoinen pallonpuolisko (N)"
              {...renderInteractiveClick('N')}
            />
            <text x="160" y="66" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1e293b" pointerEvents="none">
              N
            </text>
            <rect
              x="25"
              y="110"
              width="270"
              height="92"
              fill={zoneFill('S', 0.06)}
              stroke={zoneStroke('S')}
              strokeWidth="3"
              aria-label="Eteläinen pallonpuolisko (S)"
              {...renderInteractiveClick('S')}
            />
            <text x="160" y="158" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1e293b" pointerEvents="none">
              S
            </text>
          </g>
        )}

        {mode === 'hemisphere-ew' && (
          <g clipPath="url(#globeClip)">
            <rect
              x="25"
              y="18"
              width="135"
              height="184"
              fill={zoneFill('W', 0.06)}
              stroke={zoneStroke('W')}
              strokeWidth="3"
              aria-label="Läntinen pallonpuolisko (W)"
              {...renderInteractiveClick('W')}
            />
            <text x="95" y="114" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1e293b" pointerEvents="none">
              W
            </text>
            <rect
              x="160"
              y="18"
              width="135"
              height="184"
              fill={zoneFill('E', 0.06)}
              stroke={zoneStroke('E')}
              strokeWidth="3"
              aria-label="Itäinen pallonpuolisko (E)"
              {...renderInteractiveClick('E')}
            />
            <text x="225" y="114" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1e293b" pointerEvents="none">
              E
            </text>
          </g>
        )}

        {mode === 'quadrant' && (
          <g clipPath="url(#globeClip)">
            {[
              { id: 'NW', x: 25, y: 18, tx: 102, ty: 72 },
              { id: 'NE', x: 160, y: 18, tx: 218, ty: 72 },
              { id: 'SW', x: 25, y: 110, tx: 102, ty: 156 },
              { id: 'SE', x: 160, y: 110, tx: 218, ty: 156 },
            ].map((q) => (
              <g key={q.id} aria-label={q.id} {...renderInteractiveClick(q.id)}>
                <rect
                  x={q.x}
                  y={q.y}
                  width="135"
                  height="92"
                  fill={zoneFill(q.id, 0.05)}
                  stroke={zoneStroke(q.id)}
                  strokeWidth="3"
                />
                <text
                  x={q.tx}
                  y={q.ty}
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="800"
                  fill="#0f172a"
                  pointerEvents="none"
                >
                  {q.id}
                </text>
              </g>
            ))}
          </g>
        )}

        {mode === 'latitude-lines' && (
          <g clipPath="url(#globeClip)">
            {LATITUDE_LINES.map((line) => {
              const isSelected = selectedZoneId === line.id;
              const isCorrect = correctZoneId === line.id;

              let bandFill = 'transparent';
              let lineColor = line.id === 'equator' ? '#dc2626' : '#334155';
              let lineWidth = line.id === 'equator' ? 2.5 : 1.8;

              if (showResult) {
                if (isCorrect) {
                  bandFill = 'rgba(16, 185, 129, 0.28)';
                  lineColor = '#059669';
                  lineWidth = 4;
                } else if (isSelected) {
                  bandFill = 'rgba(244, 63, 94, 0.25)';
                  lineColor = '#e11d48';
                  lineWidth = 4;
                }
              } else if (isSelected) {
                bandFill = 'rgba(79, 70, 229, 0.24)';
                lineColor = '#4f46e5';
                lineWidth = 4;
              }

              return (
                <g
                  key={line.id}
                  aria-label={line.label}
                  {...renderInteractiveClick(line.id)}
                >
                  <rect x="25" y={line.y - 12} width="270" height="24" fill={bandFill} />
                  <line
                    x1="25"
                    y1={line.y}
                    x2="295"
                    y2={line.y}
                    stroke={lineColor}
                    strokeWidth={lineWidth}
                    strokeDasharray={line.dashed && !isSelected && !isCorrect ? '4 4' : undefined}
                  />
                  <rect
                    x="130"
                    y={line.y - 9}
                    width="60"
                    height="18"
                    rx="9"
                    fill={isSelected || (showResult && isCorrect) ? lineColor : '#ffffff'}
                    stroke={lineColor}
                    strokeWidth="1.2"
                  />
                  <text
                    x="160"
                    y={line.y + 1}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="10"
                    fontWeight="700"
                    fill={isSelected || (showResult && isCorrect) ? '#ffffff' : '#1e293b'}
                    pointerEvents="none"
                  >
                    {line.label}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Outer crisp border */}
        <ellipse cx="160" cy="110" rx="135" ry="92" fill="none" stroke="#475569" strokeWidth="2" />
      </svg>
    </div>
  );
}
