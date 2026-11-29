export function SanctuaryAtmosphere({ variant = 'hero' }: { variant?: 'hero' | 'ambient' }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Luminous Sunlight & Sanctuary Horizon Glow */}
      <div
        className="absolute -top-24 right-[-6%] h-[420px] w-[420px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(212,175,55,0.28) 0%, rgba(249,245,230,0.12) 55%, transparent 78%)',
        }}
      />
      <div
        className="absolute -bottom-28 left-[-8%] h-[360px] w-[360px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(67,182,73,0.18) 0%, rgba(11,107,43,0.08) 55%, transparent 78%)',
        }}
      />

      {/* Blockchain-Inspired Interconnected Service Network Layer (Subtle Architectural Mesh) */}
      <svg
        viewBox="0 0 1200 560"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-45"
      >
        <defs>
          <linearGradient id="meshGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#43B649" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0C2D58" stopOpacity="0.16" />
          </linearGradient>
          <radialGradient id="nodeGlowGold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle network arcs & pathways */}
        <path
          d="M 80 120 Q 340 40 620 140 T 1120 95"
          fill="none"
          stroke="url(#meshGold)"
          strokeWidth="1"
        />
        <path
          d="M 140 420 Q 430 290 740 380 T 1110 270"
          fill="none"
          stroke="url(#meshGold)"
          strokeWidth="1"
        />
        <path
          d="M 620 140 L 740 380 M 340 90 L 430 330 M 890 118 L 960 320"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity="0.16"
          strokeWidth="1"
          className="animate-network-flow"
        />

        {/* Interconnected Vertex Nodes */}
        {[
          { x: 180, y: 98 },
          { x: 420, y: 94 },
          { x: 620, y: 140 },
          { x: 890, y: 118 },
          { x: 1060, y: 102 },
          { x: 430, y: 330 },
          { x: 740, y: 380 },
          { x: 960, y: 320 },
        ].map((node, i) => (
          <g key={i}>
            <circle cx={node.x} cy={node.y} r="10" fill="url(#nodeGlowGold)" />
            <circle
              cx={node.x}
              cy={node.y}
              r="2.4"
              fill={i % 2 === 0 ? '#D4AF37' : '#43B649'}
              fillOpacity="0.7"
            />
          </g>
        ))}
      </svg>

      {variant === 'hero' && (
        <>
          {/* Ethereal Light-Form Angel Silhouette 1 (Desktop/Tablet subtle drift) */}
          <div className="hidden md:block absolute top-10 right-[18%] h-28 w-28 animate-angel-a">
            <svg viewBox="0 0 120 120" className="h-full w-full">
              <defs>
                <radialGradient id="angelHalo1" cx="50%" cy="45%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
                  <stop offset="45%" stopColor="#D4AF37" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="60" cy="54" r="46" fill="url(#angelHalo1)" />
              {/* Graceful ethereal wings */}
              <path
                d="M58 54 C42 36, 20 34, 14 48 C28 50, 42 58, 56 66 Z"
                fill="#FFFFFF"
                fillOpacity="0.58"
              />
              <path
                d="M62 54 C78 36, 100 34, 106 48 C92 50, 78 58, 64 66 Z"
                fill="#FFFFFF"
                fillOpacity="0.58"
              />
              {/* Serene figure & halo */}
              <ellipse cx="60" cy="33" rx="8" ry="2.2" fill="none" stroke="#D4AF37" strokeWidth="1.2" strokeOpacity="0.7" />
              <circle cx="60" cy="41" r="4.5" fill="#FCFBF5" fillOpacity="0.88" />
              <path
                d="M53 50 Q60 47 67 50 L72 86 Q60 92 48 86 Z"
                fill="#FCFBF5"
                fillOpacity="0.65"
              />
            </svg>
          </div>

          {/* Ethereal Light-Form Angel Silhouette 2 */}
          <div className="hidden lg:block absolute bottom-16 right-[42%] h-24 w-24 animate-angel-b">
            <svg viewBox="0 0 120 120" className="h-full w-full">
              <defs>
                <radialGradient id="angelHalo2" cx="50%" cy="45%" r="50%">
                  <stop offset="0%" stopColor="#FCFBF5" stopOpacity="0.75" />
                  <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="60" cy="56" r="42" fill="url(#angelHalo2)" />
              <path
                d="M58 56 C44 40, 24 38, 18 50 C30 52, 43 59, 56 66 Z"
                fill="#FFFFFF"
                fillOpacity="0.48"
              />
              <path
                d="M62 56 C76 40, 96 38, 102 50 C90 52, 77 59, 64 66 Z"
                fill="#FFFFFF"
                fillOpacity="0.48"
              />
              <circle cx="60" cy="43" r="4" fill="#FCFBF5" fillOpacity="0.8" />
              <path
                d="M54 52 Q60 49 66 52 L70 82 Q60 88 50 82 Z"
                fill="#FCFBF5"
                fillOpacity="0.55"
              />
            </svg>
          </div>

          {/* Floating White Dove carrying an Olive Branch */}
          <div className="hidden sm:block absolute top-14 left-[38%] h-16 w-24 animate-dove-glide">
            <svg viewBox="0 0 120 74" className="h-full w-full drop-shadow-[0_2px_10px_rgba(212,175,55,0.35)]">
              {/* Soft Wing Glow */}
              <ellipse cx="56" cy="36" rx="34" ry="18" fill="#D4AF37" fillOpacity="0.12" />
              {/* Dove Body & Wings */}
              <path
                d="M24 44 C40 42, 54 36, 70 28 C78 24, 86 24, 90 29 C84 32, 78 36, 70 44 C56 54, 38 54, 24 44 Z"
                fill="#FFFFFF"
                stroke="#D4AF37"
                strokeWidth="1.2"
              />
              <path
                d="M52 34 C44 18, 30 12, 18 14 C28 22, 36 30, 44 38 Z"
                fill="#FCFBF5"
                stroke="#D4AF37"
                strokeWidth="1.1"
              />
              <path
                d="M60 31 C56 16, 46 8, 36 8 C44 16, 50 24, 54 33 Z"
                fill="#FFFFFF"
                stroke="#D4AF37"
                strokeWidth="1"
              />
              {/* Olive Branch in Beak */}
              <path d="M90 29 Q102 27 110 22" fill="none" stroke="#0B6B2B" strokeWidth="1.4" strokeLinecap="round" />
              <ellipse cx="98" cy="24" rx="3.2" ry="1.6" transform="rotate(-24 98 24)" fill="#43B649" />
              <ellipse cx="105" cy="22" rx="3.2" ry="1.6" transform="rotate(-15 105 22)" fill="#0B6B2B" />
              <ellipse cx="102" cy="28" rx="3" ry="1.5" transform="rotate(18 102 28)" fill="#43B649" />
            </svg>
          </div>
        </>
      )}

      {/* Soft Moving Sunlight Rays */}
      {variant === 'hero' && (
        <div
          className="animate-sunray-sweep pointer-events-none absolute -top-20 left-[22%] h-[460px] w-[260px] opacity-30"
          style={{
            background:
              'linear-gradient(155deg, rgba(212,175,55,0.28) 0%, rgba(255,255,255,0.12) 45%, transparent 78%)',
            clipPath: 'polygon(30% 0%, 70% 0%, 100% 100%, 0% 100%)',
          }}
        />
      )}

      {/* Drifting Botanical Olive Leaves */}
      <svg
        viewBox="0 0 36 22"
        className="hidden sm:block absolute top-[22%] right-[11%] h-4 w-7 animate-leaf-drift"
      >
        <path d="M2 12 Q16 2 34 10 Q18 20 2 12 Z" fill="#43B649" fillOpacity="0.48" />
      </svg>
      <svg
        viewBox="0 0 36 22"
        className="hidden md:block absolute bottom-[24%] left-[8%] h-4 w-6 animate-leaf-drift"
        style={{ animationDelay: '-5.5s' }}
      >
        <path d="M2 12 Q16 2 34 10 Q18 20 2 12 Z" fill="#0B6B2B" fillOpacity="0.4" />
      </svg>

      {/* Delicate Glowing Stars */}
      <div className="absolute top-[14%] left-[28%] h-2 w-2 animate-star-twinkle">
        <svg viewBox="0 0 16 16" className="h-full w-full">
          <path d="M8 0 L9.6 6.4 L16 8 L9.6 9.6 L8 16 L6.4 9.6 L0 8 L6.4 6.4 Z" fill="#D4AF37" fillOpacity="0.7" />
        </svg>
      </div>
      <div
        className="hidden sm:block absolute top-[42%] right-[14%] h-2 w-2 animate-star-twinkle"
        style={{ animationDelay: '-2.8s' }}
      >
        <svg viewBox="0 0 16 16" className="h-full w-full">
          <path d="M8 0 L9.6 6.4 L16 8 L9.6 9.6 L8 16 L6.4 9.6 L0 8 L6.4 6.4 Z" fill="#D4AF37" fillOpacity="0.6" />
        </svg>
      </div>

      {/* Low-Density Floating Light Particles */}
      <div className="absolute top-[18%] left-[12%] h-2 w-2 rounded-full bg-[#D4AF37]/60 shadow-[0_0_12px_rgba(212,175,55,0.65)] animate-sanctuary-float" />
      <div
        className="absolute top-[34%] right-[26%] h-1.5 w-1.5 rounded-full bg-[#43B649]/55 shadow-[0_0_10px_rgba(67,182,73,0.5)] animate-sanctuary-float"
        style={{ animationDelay: '-3.5s' }}
      />
      <div
        className="hidden sm:block absolute bottom-[22%] left-[48%] h-2 w-2 rounded-full bg-[#D4AF37]/50 shadow-[0_0_12px_rgba(212,175,55,0.55)] animate-sanctuary-float"
        style={{ animationDelay: '-6s' }}
      />
      <div
        className="hidden md:block absolute top-[26%] left-[64%] h-1.5 w-1.5 rounded-full bg-[#F9F5E6] shadow-[0_0_10px_rgba(212,175,55,0.75)] animate-sanctuary-float"
        style={{ animationDelay: '-8s' }}
      />
    </div>
  );
}
