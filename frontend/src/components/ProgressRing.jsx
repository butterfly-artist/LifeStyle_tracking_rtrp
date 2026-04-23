import React from 'react';

const ProgressRing = ({ radius = 60, stroke = 12, progress = 0, color = "#64ffda", icon: Icon, value, label }) => {
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  // Cap at 100%
  const clampedProgress = Math.min(Math.max(progress, 0), 100);
  const strokeDashoffset = circumference - (clampedProgress / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex items-center justify-center" style={{ width: radius * 2, height: radius * 2 }}>
        <svg
          height={radius * 2}
          width={radius * 2}
          className="absolute transform -rotate-90"
        >
          {/* Background Ring */}
          <circle
            stroke="#e2e8f0"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress Ring */}
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
          {Icon && <Icon size={24} color={color} className="mb-1" />}
          <span className="text-xl font-bold text-gray-800">{value}</span>
        </div>
      </div>
      {label && <span className="mt-4 text-sm font-medium text-gray-500 text-center">{label}</span>}
    </div>
  );
};

export default ProgressRing;
