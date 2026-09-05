import { useNavigate } from 'react-router-dom';

export default function Button({ 
  children, 
  to, 
  onClick, 
  variant = 'primary', 
  className = '' 
}) {
  const navigate = useNavigate();

  // Core Tailwind classes shared by all buttons
  const baseStyles = 'px-5 py-2.5 rounded-lg font-medium transition-all duration-200 active:scale-98 text-sm cursor-pointer shadow-sm';
  
  // Dynamic variant styles
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-blue-100',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
    outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50'
  };

  // If a 'to' prop is passed, turn this button into a navigation handler
  const handlePress = (e) => {
    if (to) {
      navigate(to);
    } else if (onClick) {
      onClick(e);
    }
  };

  return (
    <button 
      onClick={handlePress}
      className={`${baseStyles} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}