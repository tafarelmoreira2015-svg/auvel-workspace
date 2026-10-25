const Card = ({ children, className = '', noPadding = false }) => (
  <div className={`bg-[#FFFFFF] border border-[#E8E7E3] rounded-xl shadow-sm overflow-hidden ${noPadding ? '' : 'p-6'} ${className}`}>
    {children}
  </div>
);

export default Card;
