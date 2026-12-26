// Light falling gold sparkles over the page (New Year). Pure CSS animation, ignores clicks, and is hidden for visitors who
// prefer reduced motion. Values are fixed (not random) so the server and browser render the same thing.
const FLAKES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 3 + ((i * 5) % 4),
  duration: 12 + ((i * 7) % 11),
  delay: -((i * 3) % 14),
  drift: ((i % 2 === 0 ? 1 : -1) * (14 + ((i * 11) % 30))),
}));

export function Snowfall() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="snowflake"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            ["--snow-duration" as string]: `${flake.duration}s`,
            ["--snow-delay" as string]: `${flake.delay}s`,
            ["--snow-drift" as string]: `${flake.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
