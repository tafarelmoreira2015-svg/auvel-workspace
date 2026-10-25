const Input = ({ label, id, type = 'text', placeholder, value, onChange, icon: Icon, rightIcon: RightIcon, onRightIconClick, required = false }) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label htmlFor={id} className="text-sm font-medium text-[#242424]">{label}</label>}
    <div className="relative flex items-center">
      {Icon && <Icon size={18} className="absolute left-3 text-[#737373]" />}
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        required={required}
        value={value}
        onChange={onChange}
        className={`w-full bg-white border border-[#E8E7E3] rounded-lg text-sm text-[#171717] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#547C68] focus:border-transparent transition-shadow
          ${Icon ? 'pl-10' : 'pl-3'} ${RightIcon ? 'pr-10' : 'pr-3'} py-2.5`}
      />
      {RightIcon && (
        <button type="button" onClick={onRightIconClick} className="absolute right-3 text-[#737373] hover:text-[#171717] focus:outline-none">
          <RightIcon size={18} />
        </button>
      )}
    </div>
  </div>
);

export default Input;
