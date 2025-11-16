import React from 'react';

/**
 * Props for the Card component.
 */
interface CardProps {
  title: string | React.ReactNode; // The title of the card. Can be a string or a more complex React node.
  value?: string; // An optional primary value to display prominently (e.g., a statistic).
  icon: React.ReactNode; // The SVG icon to display in the top right corner.
  children?: React.ReactNode; // Any content to be rendered inside the card's body.
  className?: string; // Additional Tailwind CSS classes to apply to the card container.
  iconColorClass?: string; // Custom color class for the icon background. Defaults to the primary brand color.
}

/**
 * A reusable card component used as a primary container for content sections throughout the application.
 * It provides a consistent style with a title, icon, and a slot for child content.
 */
const Card: React.FC<CardProps> = ({ title, value, icon, children, className = '', iconColorClass = 'text-brand-primary' }) => {
  return (
    <div className={`bg-dark-2 p-6 rounded-2xl shadow-lg border border-dark-3 transform hover:-translate-y-1 transition-transform duration-300 ease-in-out ${className}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {/* Card Title */}
          <div className="text-sm font-medium text-light-2 uppercase tracking-wider">{title}</div>
          {/* Optional Prominent Value */}
          {value && <p className="text-3xl font-bold text-light-1 mt-2">{value}</p>}
        </div>
        {/* Icon */}
        <div className={`p-3 rounded-full bg-dark-3 ${iconColorClass}`}>
          {icon}
        </div>
      </div>
      {/* Child Content */}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
};

export default Card;