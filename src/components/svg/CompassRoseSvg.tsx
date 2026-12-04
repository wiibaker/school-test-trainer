import type { CompassDirection } from '../../types/test';

interface CompassRoseSvgProps {
  selected?: CompassDirection;
  correctDirection?: CompassDirection;
  showResult?: boolean;
  disabled?: boolean;
  labelMode?: 'none' | 'en' | 'fi';
  onSelect?: (dir: CompassDirection) => void;
  compact?: boolean;
}

interface DirectionSpec {
  dir: CompassDirection;
  angleDeg: number;
  en: string;
  fi: string;
  major: boolean;
}

const DIRECTIONS: DirectionSpec[] = [
  { dir: 'N', angleDeg: -90, en: 'N', fi: 'Pohjoinen', major: true },
  { dir: 'NE', angleDeg: -45, en: 'NE', fi: 'Koillinen', major: false },
  { dir: 'E', angleDeg: 0, en: 'E', fi: 'Itä', major: true },
  { dir: 'SE', angleDeg: 45, en: 'SE', fi: 'Kaakko', major: false },
  { dir: 'S', angleDeg: 90, en: 'S', fi: 'Etelä', major: true },
  { dir: 'SW', angleDeg: 135, en: 'SW', fi: 'Lounas', major: false },
  { dir: 'W', angleDeg: 180, en: 'W', fi: 'Länsi', major: true },
  { dir: 'NW', angleDeg: -135, en: 'NW', fi: 'Luode', major: false },
];

export function CompassRoseSvg({
  selected,
  correctDirection,
  showResult = false,
  disabled = false,
  labelMode = 'en',
  onSelect,
  compact = false,
}: CompassRoseSvgProps) {
  const cx = 160;
  const cy = 160;
  const buttonRadius = 114;

  const getStateStyles = (dir: CompassDirection) => {
    const isSelected = selected === dir;
    const isCorrect = correctDirection === dir;

    if (showResult) {
      if (isCorrect) {
        return {
          fill: '#10b981',
          stroke: '#047857',
          text: '#ffffff',
        };
      }
      if (isSelected && !isCorrect) {
        return {
          fill: '#f43f5e',
          stroke: '#be123c',
          text: '#ffffff',
        };
      }
    }

    if (isSelected) {
      return {
        fill: '#4f46e5',
        stroke: '#3730a3',
        text: '#ffffff',
      };
    }

    return {
      fill: '#ffffff',
      stroke: '#cbd5e1',
      text: '#1e293b',
    };
  };

  return (
    <div className={`mx-auto w-full ${compact ? 'max-w-[210px]' : 'max-w-[300px]'}`}>
      <svg
        viewBox="0 0 320 320"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Compass rose"
      >
        <circle cx={cx} cy={cy} r={146} fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
        <circle cx={cx} cy={cy} r={86} fill="none" stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth="1.5" />

        {/* Intercardinal needles */}
        <g fill="#94a3b8" opacity="0.55">
          <polygon points="160,160 170,150 218,102 150,150" />
          <polygon points="160,160 170,170 218,218 150,170" />
          <polygon points="160,160 150,170 102,218 170,170" />
          <polygon points="160,160 150,150 102,102 170,150" />
        </g>

        {/* Cardinal needles */}
        <polygon points="160,72 172,160 160,160" fill="#4f46e5" />
        <polygon points="160,72 148,160 160,160" fill="#818cf8" />
        <polygon points="248,160 160,172 160,160" fill="#64748b" />
        <polygon points="248,160 160,148 160,160" fill="#94a3b8" />
        <polygon points="160,248 148,160 160,160" fill="#64748b" />
        <polygon points="160,248 172,160 160,160" fill="#94a3b8" />
        <polygon points="72,160 160,148 160,160" fill="#64748b" />
        <polygon points="72,160 160,172 160,160" fill="#94a3b8" />

        <circle cx={cx} cy={cy} r={10} fill="#ffffff" stroke="#4f46e5" strokeWidth="3" />

        {DIRECTIONS.map((item) => {
          const rad = (item.angleDeg * Math.PI) / 180;
          const x = cx + Math.cos(rad) * buttonRadius;
          const y = cy + Math.sin(rad) * buttonRadius;
          const style = getStateStyles(item.dir);
          const isInteractive = Boolean(onSelect) && !disabled;

          const labelText =
            labelMode === 'none'
              ? item.dir === 'N'
                ? 'N'
                : '?'
              : labelMode === 'fi'
                ? item.fi.slice(0, 3)
                : item.en;

          return (
            <g
              key={item.dir}
              role={isInteractive ? 'button' : undefined}
              tabIndex={isInteractive ? 0 : undefined}
              aria-label={`${item.en} (${item.fi})`}
              onClick={() => isInteractive && onSelect?.(item.dir)}
              onKeyDown={(e) => {
                if (isInteractive && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onSelect?.(item.dir);
                }
              }}
              className={isInteractive ? 'cursor-pointer focus:outline-none' : ''}
            >
              <circle
                cx={x}
                cy={y}
                r={item.major ? 26 : 23}
                fill={style.fill}
                stroke={style.stroke}
                strokeWidth="2.5"
              />
              <text
                x={x}
                y={y + 1}
                textAnchor="middle"
                dominantBaseline="central"
                fill={style.text}
                fontSize={item.major ? '14' : '12'}
                fontWeight="700"
              >
                {labelText}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
