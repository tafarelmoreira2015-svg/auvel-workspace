const Button = ({ children, variant = 'primary', icon: Icon, className = '', onClick, type = 'button', fullWidth = false, disabled = false }) => {
  const baseStyle = "inline-flex items-center justify-center gap-2 font-medium transition-colors rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-2";
  const variants = {
    primary: "bg-[#547C68] text-white hover:bg-[#436353] focus:ring-[#547C68]",
    secondary: "bg-white border border-[#E8E7E3] text-[#171717] hover:bg-[#F8F7F4] focus:ring-[#E8E7E3]",
    ghost: "bg-transparent text-[#737373] hover:text-[#171717] hover:bg-[#F8F7F4]",
    danger: "bg-[#B95C59] text-white hover:bg-[#9d4d4b] focus:ring-[#B95C59]",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
};

export default Button;
