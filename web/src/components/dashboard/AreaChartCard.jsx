import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

const RANGES = [
  { key: "1d", label: "1D" },
  { key: "1w", label: "1W" },
  { key: "1m", label: "1M" },
];

export default function AreaChartCard({
  title = "Temperature Chart",
  data = [],
  unit = "°C",
  range = "1d",
  onRangeChange,
  className = "",
}) {
  return (
    <div
      className={`bg-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between h-[280px] ${className}`}
    >
      {/* Header with Day / Week / Month Toggle */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <h3 className="text-lg font-medium text-text-main tracking-tight">
          {title}
        </h3>

        <div className="flex items-center bg-track rounded-full p-0.5 shrink-0">
          {RANGES.map((r) => {
            const active = range === r.key;
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => onRangeChange?.(r.key)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-mint text-[#181A19]"
                    : "text-text-muted hover:text-text-main"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full h-54 pt-1 select-none outline-none focus:outline-none focus-within:outline-none [&_.recharts-surface]:outline-none [&_.recharts-wrapper]:outline-none [&_svg]:outline-none [&_*:focus]:outline-none">
        {data.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-text-muted">
            No temperature logs recorded yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
              accessibilityLayer={false}
            >
              <defs>
                <linearGradient id="mintAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#99FFD5" stopOpacity={0.45} />
                  <stop offset="85%" stopColor="#99FFD5" stopOpacity={0.05} />
                  <stop offset="100%" stopColor="#99FFD5" stopOpacity={0} />
                </linearGradient>
              </defs>

              <XAxis
                dataKey="time"
                stroke="#879B93"
                fontSize={12}
                fontWeight={300}
                tickLine={false}
                axisLine={{ stroke: "#3C423C" }}
                interval={0}
                dy={6}
              />

              <YAxis
                stroke="#879B93"
                fontSize={12}
                fontWeight={300}
                tickLine={false}
                axisLine={{ stroke: "#3C423C" }}
                domain={unit === "°F" ? [30, 140] : [0, 70]}
                ticks={unit === "°F" ? [30, 50, 70, 90, 110, 130] : [0, 10, 20, 30, 40, 50, 60, 70]}
                dx={-4}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#242724",
                  border: "none",
                  borderRadius: "16px",
                  color: "#DEFFF2",
                  fontSize: "13px",
                  boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
                }}
                formatter={(val) => [`${val} ${unit}`, "Temperature"]}
                labelFormatter={(_label, payload) =>
                  payload?.[0]?.payload?.fullDate || ""
                }
              />

              <Area
                type="monotone"
                dataKey="temp"
                stroke="#99FFD5"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#mintAreaGradient)"
                dot={{
                  fill: "#FFFFFF",
                  stroke: "#99FFD5",
                  strokeWidth: 2,
                  r: 3.5,
                }}
                activeDot={{
                  r: 5,
                  fill: "#99FFD5",
                  stroke: "#181A19",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
